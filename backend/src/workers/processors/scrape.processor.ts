import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job, UnrecoverableError } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service';
import { CreditsService } from '../../credits/credits.service';
import { GooglePlacesService, PlaceResult } from '../services/google-places.service';
import { normalizeFilters, rejectByWebsite, rejectBySearchResult } from '../../common/job-filters';
import { DirectoryFactoryService } from '../../directories/services/directory-factory.service';
import { QUEUES, WORKER_OPTIONS } from '../queues';
import { Prisma } from '@prisma/client';
import { classifySocialUrl } from '../../common/social-links';
import { countryConfig } from '../../common/countries';
import { formatPhone } from '../../common/phone';
import { contactRestrictionFor, entityTypeFromName } from '../../common/compliance';
import { LeadSourceRegistry, ApiSourceId } from '../../sources/sources.module';
import { SourceLead } from '../../sources/source.types';
import * as crypto from 'crypto';

interface ScrapeJobData {
  jobId: string;
  organizationId: string;
  keywords: string[];
  location: string;
  source?: string;
  country?: string;
  filters?: Record<string, any>;
  resuming?: boolean;
}

@Processor(QUEUES.SCRAPE, WORKER_OPTIONS)
export class ScrapeProcessor extends WorkerHost {
  private readonly logger = new Logger(ScrapeProcessor.name);

  constructor(
    private prisma: PrismaService,
    private creditsService: CreditsService,
    private googlePlaces: GooglePlacesService,
    private directoryFactory: DirectoryFactoryService,
    private sources: LeadSourceRegistry,
    @InjectQueue(QUEUES.ENRICH) private enrichQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<ScrapeJobData>): Promise<any> {
    const { jobId, resuming } = job.data;
    // The DB row is the source of truth: older queue payloads (and resumes)
    // may lack source/country.
    const row = await this.prisma.scrapeJob.findUnique({
      where: { id: jobId },
      select: { source: true, country: true },
    });
    const source = row?.source || job.data.source || 'google_places';
    const country = row?.country || job.data.country || 'NG';
    const data: ScrapeJobData = { ...job.data, source, country };
    this.logger.log(`Processing scrape job ${jobId} from source: ${source}`);

    try {
      // Update job status
      await this.prisma.scrapeJob.update({
        where: { id: jobId },
        data: {
          status: 'running',
          startedAt: resuming ? undefined : new Date(),
        },
      });

      // Route to appropriate scraper
      if (this.sources.isApiSource(source)) {
        return await this.processSourceScrape(data, source);
      } else if (this.directoryFactory.isDirectorySource(source)) {
        return await this.processDirectoryScrape(data);
      } else {
        return await this.processGooglePlacesScrape(data);
      }
    } catch (error) {
      this.logger.error(`Job ${jobId} failed:`, error);

      const failed = await this.prisma.scrapeJob.update({
        where: { id: jobId },
        data: {
          status: 'failed',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        },
      });

      // On the last attempt, settle credits: keep what the saved leads used
      // and refund the rest, instead of leaving them reserved forever.
      const finalAttempt =
        error instanceof UnrecoverableError || job.attemptsMade + 1 >= (job.opts.attempts ?? 1);
      if (finalAttempt && failed.creditsReserved > 0) {
        const alreadySettled = await this.prisma.creditTransaction.findFirst({
          where: { referenceId: jobId, type: 'job_finalize' },
          select: { id: true },
        });
        if (!alreadySettled) {
          await this.creditsService
            .finalizeCredits(failed.organizationId, jobId, failed.creditsUsed, failed.creditsReserved)
            .catch((err) => this.logger.error(`Credit settlement failed for job ${jobId}:`, err));
        }
      }

      throw error;
    }
  }

  /**
   * Process scrape job using directory scrapers (Yellow Pages, BBB)
   */
  private async processDirectoryScrape(data: ScrapeJobData): Promise<any> {
    const { jobId, organizationId, keywords, location, source } = data;
    
    let totalLeadsFound = 0;
    let creditsUsed = 0;

    // Get existing leads for dedupe
    const existingHashes = new Set(
      (
        await this.prisma.lead.findMany({
          where: { organizationId, dedupeHash: { not: null } },
          select: { dedupeHash: true },
        })
      ).map((l) => l.dedupeHash),
    );

    // Scrape from directory source
    const scraper = this.directoryFactory.getScraper(source as any);
    if (!scraper) {
      throw new Error(`No scraper available for source: ${source}`);
    }

    const directoryLeads = await scraper.scrape({
      keywords,
      location,
      maxResults: 100,
    });

    // Process each lead
    for (const lead of directoryLeads) {
      // Check if job was paused
      const currentJob = await this.prisma.scrapeJob.findUnique({
        where: { id: jobId },
      });
      if (currentJob?.status === 'paused' || currentJob?.status === 'canceled') {
        this.logger.log(`Job ${jobId} was paused/canceled, stopping`);
        break;
      }

      // Generate dedupe hash
      const dedupeHash = this.generateDedupeHash(
        lead.sourceId,
        lead.phone,
        lead.email,
      );

      // Skip duplicates
      if (existingHashes.has(dedupeHash)) continue;

      // Create lead record
      const createdLead = await this.prisma.lead.create({
        data: {
          organizationId,
          jobId,
          name: lead.name,
          category: lead.category || keywords[0],
          address: lead.address,
          phone: formatPhone(lead.phone, 'US'),
          email: lead.email,
          emailSource: lead.email ? 'directory' : null,
          country: 'US',
          entityType: entityTypeFromName(lead.name),
          contactRestriction: contactRestrictionFor('US', entityTypeFromName(lead.name)),
          website: lead.website,
          rating: lead.rating,
          reviewCount: lead.reviewCount,
          source: source,
          sourceId: lead.sourceId,
          sourceUrl: lead.sourceUrl,
          dedupeHash,
          rawData: lead.rawData,
        },
      });

      totalLeadsFound++;
      creditsUsed++;
      existingHashes.add(dedupeHash);

      // Queue enrichment if has website
      if (lead.website) {
        await this.enrichQueue.add(
          'enrich',
          {
            leadId: createdLead.id,
            organizationId,
            website: lead.website,
          },
          { delay: 1000 },
        );
      }

      // Update progress
      const progress = Math.round((totalLeadsFound / directoryLeads.length) * 100);
      await this.prisma.scrapeJob.update({
        where: { id: jobId },
        data: {
          leadsFound: totalLeadsFound,
          creditsUsed,
          progress: Math.min(progress, 100),
        },
      });
    }

    // Finalize job
    await this.finalizeJob(jobId, organizationId, totalLeadsFound, creditsUsed);
    return { leadsFound: totalLeadsFound };
  }

  /**
   * Process scrape job using Google Places API (existing logic)
   */
  private async processGooglePlacesScrape(data: ScrapeJobData): Promise<any> {
    const { jobId, organizationId, keywords, location } = data;
    const country = data.country || 'NG';
    const region = countryConfig(country).googleRegion;
    const filters = normalizeFilters(data.filters);

    const jobRow = await this.prisma.scrapeJob.findUnique({ where: { id: jobId } });
    // Each lead costs one credit and only creditsReserved were reserved, so that
    // is the hard ceiling. On a resume, the leads already saved count toward it.
    const target = Math.max(0, jobRow?.creditsReserved ?? 0);
    let totalLeadsFound = jobRow?.leadsFound ?? 0;
    let creditsUsed = jobRow?.creditsUsed ?? 0;
    const rejected: Record<string, number> = {};

    // Get existing leads to check for duplicates
    const existingPlaceIds = new Set(
      (
        await this.prisma.lead.findMany({
          where: { organizationId, placeId: { not: null } },
          select: { placeId: true },
        })
      ).map((l) => l.placeId),
    );
    // Places seen during this run, kept or rejected, so overlapping grid cells
    // and pages never re-evaluate (or re-pay Details for) the same business.
    const seenThisRun = new Set<string>();
    // Where results actually are, so the grid can be built without the
    // Geocoding API (which this key may not have enabled).
    const seenPoints: Array<{ lat: number; lng: number }> = [];

    // Each candidate costs a paid Place Details call before the website filter
    // can judge it. "No website" is rare in mature markets, so cap the spend.
    const detailsBudget = target > 0 ? target * 15 + 30 : 300;
    let detailsCalls = 0;
    let budgetHit = false;

    const isStopped = async () => {
      const current = await this.prisma.scrapeJob.findUnique({
        where: { id: jobId },
        select: { status: true },
      });
      return current?.status === 'paused' || current?.status === 'canceled';
    };
    const targetReached = () => target > 0 && totalLeadsFound >= target;

    // Pass 1: city-wide text search, all pages, for every keyword.
    // Pass 2: only if still short of the target, tile the area and search each
    // cell — this is where the smaller, less-contacted businesses come from.
    type Pass = { label: string; keyword: string; pages: () => AsyncGenerator<PlaceResult[]> };
    const passes: Pass[] = keywords.map((keyword) => ({
      label: `"${keyword}" in "${location}"`,
      keyword,
      pages: () => this.googlePlaces.textSearchPages(keyword, location, region),
    }));

    let gridQueued = false;
    let stopped = false;

    for (let p = 0; !stopped && !targetReached(); p++) {
      // Grid passes are appended lazily, only once the text passes are done and
      // still fell short, so a job that fills up early never pays for geocoding.
      if (p === passes.length) {
        if (gridQueued) break;
        gridQueued = true;
        passes.push(...(await this.buildGridPasses(keywords, location, seenPoints, region)));
        if (p === passes.length) break;
      }

      const pass = passes[p];
      this.logger.log(`Searching: ${pass.label}`);

      for await (const places of pass.pages()) {
        if (await isStopped()) {
          this.logger.log(`Job ${jobId} was paused/canceled, stopping`);
          stopped = true;
          break;
        }

        for (const place of places) {
          if (targetReached()) break;
          if (!place.place_id || seenThisRun.has(place.place_id)) continue;
          seenThisRun.add(place.place_id);
          const loc = place.geometry?.location;
          if (loc && !gridQueued) seenPoints.push({ lat: loc.lat, lng: loc.lng });
          if (existingPlaceIds.has(place.place_id)) continue;

          const cheapReject = rejectBySearchResult(place, filters);
          if (cheapReject) {
            rejected[cheapReject] = (rejected[cheapReject] ?? 0) + 1;
            continue;
          }

          // Places (New) results already carry website + phone: free to judge.
          if (!place.contactKnown) {
            if (detailsCalls >= detailsBudget) {
              budgetHit = true;
              break;
            }
            detailsCalls++;
          }
          const created = await this.saveGooglePlace(place, pass.keyword, jobId, organizationId, filters, country);
          if (typeof created === 'string') {
            rejected[created] = (rejected[created] ?? 0) + 1;
            continue;
          }
          if (!created) continue;

          totalLeadsFound++;
          creditsUsed++;
          existingPlaceIds.add(place.place_id);

          await this.prisma.scrapeJob.update({
            where: { id: jobId },
            data: {
              leadsFound: totalLeadsFound,
              creditsUsed,
              progress: target > 0 ? Math.min(99, Math.round((totalLeadsFound / target) * 100)) : 0,
            },
          });

          // Small delay to respect rate limits
          await this.delay(200);
        }

        if (targetReached() || budgetHit) break;
      }
      if (budgetHit) {
        this.logger.warn(
          `Job ${jobId}: stopped after ${detailsCalls} Place Details lookups (budget) with ` +
            `${totalLeadsFound}/${target} leads. Few businesses here match the filters.`,
        );
        break;
      }
    }

    if (Object.keys(rejected).length > 0) {
      this.logger.log(`Job ${jobId} filtered out: ${JSON.stringify(rejected)}`);
    }

    // Finalize job
    await this.finalizeJob(jobId, organizationId, totalLeadsFound, creditsUsed);
    return { leadsFound: totalLeadsFound, filteredOut: rejected };
  }

  /**
   * Companies House, ABN Lookup and Foursquare. Registry results carry no
   * phone or website, so each one is looked up on Google (when matchGoogle is
   * on) to fill those in; businesses with no Maps listing are still kept,
   * because brand-new companies without a web presence are the target.
   */
  private async processSourceScrape(data: ScrapeJobData, source: ApiSourceId): Promise<any> {
    const { jobId, organizationId, keywords, location } = data;
    const country = data.country || 'NG';
    const region = countryConfig(country).googleRegion;
    const filters = normalizeFilters(data.filters);
    const provider = this.sources.get(source);
    try {
      provider.assertConfigured();
    } catch (err) {
      // A missing API key will not fix itself on retry.
      throw new UnrecoverableError((err as Error).message);
    }

    const jobRow = await this.prisma.scrapeJob.findUnique({ where: { id: jobId } });
    const target = Math.max(0, jobRow?.creditsReserved ?? 0);
    let totalLeadsFound = jobRow?.leadsFound ?? 0;
    let creditsUsed = jobRow?.creditsUsed ?? 0;
    const rejected: Record<string, number> = {};
    const reject = (reason: string) => (rejected[reason] = (rejected[reason] ?? 0) + 1);
    const targetReached = () => target > 0 && totalLeadsFound >= target;

    const known = await this.prisma.lead.findMany({
      where: { organizationId, OR: [{ source, sourceId: { not: null } }, { placeId: { not: null } }] },
      select: { source: true, sourceId: true, placeId: true },
    });
    const knownSourceIds = new Set(known.filter((l) => l.source === source).map((l) => l.sourceId));
    const knownPlaceIds = new Set(known.map((l) => l.placeId).filter(Boolean));

    let stopped = false;
    const stream = provider.search({
      keywords,
      location,
      country,
      incorporatedWithinDays: filters.incorporatedWithinDays,
    });

    for await (const batch of stream) {
      const status = await this.prisma.scrapeJob.findUnique({ where: { id: jobId }, select: { status: true } });
      if (status?.status === 'paused' || status?.status === 'canceled') {
        this.logger.log(`Job ${jobId} was paused/canceled, stopping`);
        stopped = true;
        break;
      }

      for (const lead of batch) {
        if (targetReached()) break;
        if (!lead.sourceId || knownSourceIds.has(lead.sourceId)) continue;
        knownSourceIds.add(lead.sourceId);

        const saved = await this.saveSourceLead(lead, {
          source,
          country,
          region,
          jobId,
          organizationId,
          filters,
          matchGoogle: provider.needsContactMatch && filters.matchGoogle,
          knownPlaceIds,
        });
        if (typeof saved === 'string') {
          reject(saved);
          continue;
        }

        totalLeadsFound++;
        creditsUsed++;
        await this.prisma.scrapeJob.update({
          where: { id: jobId },
          data: {
            leadsFound: totalLeadsFound,
            creditsUsed,
            progress: target > 0 ? Math.min(99, Math.round((totalLeadsFound / target) * 100)) : 0,
          },
        });
      }
      if (targetReached()) break;
    }

    // Stop the generator's pending API calls once we have enough.
    if (!stopped) await stream.return(undefined);

    if (Object.keys(rejected).length > 0) {
      this.logger.log(`Job ${jobId} filtered out: ${JSON.stringify(rejected)}`);
    }
    await this.finalizeJob(jobId, organizationId, totalLeadsFound, creditsUsed);
    return { leadsFound: totalLeadsFound, filteredOut: rejected };
  }

  /** Persists one source lead. Returns the lead, or a rejection reason. */
  private async saveSourceLead(
    lead: SourceLead,
    ctx: {
      source: ApiSourceId;
      country: string;
      region: string;
      jobId: string;
      organizationId: string;
      filters: ReturnType<typeof normalizeFilters>;
      matchGoogle: boolean;
      knownPlaceIds: Set<string | null>;
    },
  ): Promise<{ id: string } | string> {
    const { source, country, region, jobId, organizationId, filters } = ctx;

    let place: PlaceResult | null = null;
    let details: Awaited<ReturnType<GooglePlacesService['getDetails']>> = null;
    if (ctx.matchGoogle) {
      place = await this.googlePlaces
        .findPlace(lead.name, lead.postcode || lead.address, region)
        .catch((err) => {
          this.logger.warn(`Google match failed for "${lead.name}": ${err.message}`);
          return null;
        });
      // Already saved from a Google Maps search: don't create a second copy.
      if (place && ctx.knownPlaceIds.has(place.place_id)) return 'duplicate';
      if (place) {
        const cheapReject = rejectBySearchResult(place, filters);
        if (cheapReject) return cheapReject;
        details = place.contactKnown
          ? { phone: place.phone, website: place.website }
          : await this.googlePlaces.getDetails(place.place_id);
      }
    }

    const socialLinks: Record<string, string> = { ...(lead.socialLinks ?? {}) };
    let website = lead.website ?? null;
    if (!website && details?.website) {
      const social = classifySocialUrl(details.website);
      if (social) socialLinks[social.platform] = social.url;
      else website = details.website;
    }

    const websiteReject = rejectByWebsite(website, filters);
    if (websiteReject) return websiteReject;

    const dedupeHash = this.generateDedupeHash(`${source}:${lead.sourceId}`);
    const existing = await this.prisma.lead.findFirst({
      where: { organizationId, dedupeHash },
      select: { id: true },
    });
    if (existing) return 'duplicate';

    const entityType = lead.entityType ?? entityTypeFromName(lead.name);
    const created = await this.prisma.lead.create({
      data: {
        organizationId,
        jobId,
        name: lead.name,
        category: lead.category,
        address: place?.formatted_address ?? lead.address,
        phone: formatPhone(lead.phone ?? details?.phone, country),
        email: lead.email ?? null,
        emailSource: lead.email ? 'directory' : null,
        website,
        source,
        sourceId: lead.sourceId,
        sourceUrl: lead.sourceUrl,
        placeId: place?.place_id,
        rating: place?.rating,
        reviewCount: place?.user_ratings_total,
        latitude: place?.geometry?.location?.lat ?? lead.latitude,
        longitude: place?.geometry?.location?.lng ?? lead.longitude,
        country,
        entityType,
        registrationNumber: lead.registrationNumber,
        incorporatedOn: lead.incorporatedOn ? new Date(lead.incorporatedOn) : null,
        decisionMakers: lead.decisionMakers?.length
          ? (lead.decisionMakers as unknown as Prisma.InputJsonValue)
          : Prisma.DbNull,
        contactRestriction: contactRestrictionFor(country, entityType),
        dedupeHash,
        rawData: { source: lead.rawData, place, details } as unknown as Prisma.InputJsonValue,
      },
    });
    if (place) ctx.knownPlaceIds.add(place.place_id);

    if (Object.keys(socialLinks).length > 0) {
      await this.prisma.leadEnrichment.create({
        data: {
          leadId: created.id,
          extractedEmails: [],
          extractedPhones: [],
          socialLinks: socialLinks as Prisma.InputJsonValue,
          source,
        },
      });
    }

    await this.enrichQueue.add(
      'enrich',
      { leadId: created.id, organizationId, website: website ?? undefined },
      { delay: 1000 },
    );
    return created;
  }

  private async buildGridPasses(
    keywords: string[],
    location: string,
    seenPoints: Array<{ lat: number; lng: number }> = [],
    region?: string,
  ): Promise<Array<{ label: string; keyword: string; pages: () => AsyncGenerator<PlaceResult[]> }>> {
    const viewport =
      (await this.googlePlaces.geocodeViewport(location, region)) ?? GooglePlacesService.viewportFromPoints(seenPoints);
    if (!viewport) return [];

    const cells = GooglePlacesService.buildGrid(viewport);
    this.logger.log(`Grid search for "${location}": ${cells.length} cells`);

    // Cell-major order: cover each neighbourhood for all keywords before moving
    // outward, so a job that stops early has the densest area fully searched.
    return cells.flatMap((cell, i) =>
      keywords.map((keyword) => ({
        label: `"${keyword}" in cell ${i + 1}/${cells.length}`,
        keyword,
        pages: () => this.googlePlaces.nearbyKeywordPages(keyword, cell, region),
      })),
    );
  }

  /**
   * Fetches Details, applies the website filter and persists the lead.
   * Returns the new lead, a rejection reason string, or null for a duplicate.
   */
  private async saveGooglePlace(
    place: PlaceResult,
    keyword: string,
    jobId: string,
    organizationId: string,
    filters: ReturnType<typeof normalizeFilters>,
    country: string,
  ): Promise<{ id: string } | string | null> {
    const details = place.contactKnown
      ? { phone: place.phone, website: place.website }
      : await this.googlePlaces.getDetails(place.place_id);

    // Google Places' "website" is frequently a social profile rather than a
    // real site. Treating those as websites would wrongly mark the business
    // as having one, so classify before storing.
    const socialFromPlaces = classifySocialUrl(details?.website);
    const realWebsite = socialFromPlaces ? null : details?.website ?? null;

    const websiteReject = rejectByWebsite(realWebsite, filters);
    if (websiteReject) return websiteReject;

    const dedupeHash = this.generateDedupeHash(place.place_id, details?.phone, details?.email);
    const existing = await this.prisma.lead.findFirst({
      where: { organizationId, dedupeHash },
      select: { id: true },
    });
    if (existing) return null;

    const lead = await this.prisma.lead.create({
      data: {
        organizationId,
        jobId,
        name: place.name,
        category: keyword,
        address: place.formatted_address ?? place.vicinity,
        placeId: place.place_id,
        rating: place.rating,
        reviewCount: place.user_ratings_total,
        latitude: place.geometry?.location?.lat,
        longitude: place.geometry?.location?.lng,
        phone: formatPhone(details?.phone, country),
        website: realWebsite,
        source: 'google_places',
        country,
        entityType: entityTypeFromName(place.name),
        contactRestriction: contactRestrictionFor(country, entityTypeFromName(place.name)),
        dedupeHash,
        // Interfaces lack an index signature, so they need widening to satisfy Prisma's JSON input type.
        rawData: { place, details } as unknown as Prisma.InputJsonValue,
      },
    });

    // Record the profile Places handed us, so it is not lost.
    if (socialFromPlaces) {
      await this.prisma.leadEnrichment.create({
        data: {
          leadId: lead.id,
          extractedEmails: [],
          extractedPhones: [],
          socialLinks: {
            [socialFromPlaces.platform]: socialFromPlaces.url,
          } as Prisma.InputJsonValue,
          source: 'google_places',
        },
      });
    }

    // Every lead gets enriched. With a real site we crawl it; without one the
    // processor falls back to searching for social profiles, which is exactly
    // the case that matters for no-website prospects.
    await this.enrichQueue.add(
      'enrich',
      {
        leadId: lead.id,
        organizationId,
        website: realWebsite ?? undefined,
      },
      { delay: 1000 },
    );

    return lead;
  }

  private async finalizeJob(
    jobId: string,
    organizationId: string,
    leadsFound: number,
    creditsUsed: number,
  ): Promise<void> {
    const finalJob = await this.prisma.scrapeJob.findUnique({
      where: { id: jobId },
    });

    if (finalJob?.status === 'running') {
      await this.prisma.scrapeJob.update({
        where: { id: jobId },
        data: {
          status: 'completed',
          progress: 100,
          completedAt: new Date(),
        },
      });

      // Finalize credits
      await this.creditsService.finalizeCredits(
        organizationId,
        jobId,
        creditsUsed,
        finalJob.creditsReserved,
      );
    }

    this.logger.log(`Job ${jobId} completed: ${leadsFound} leads found`);
  }

  private generateDedupeHash(id?: string, phone?: string, email?: string): string {
    const data = `${id || ''}|${phone || ''}|${email || ''}`;
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job, error: Error) {
    this.logger.error(`Job ${job.id} failed after ${job.attemptsMade} attempts:`, error.message);
  }
}
