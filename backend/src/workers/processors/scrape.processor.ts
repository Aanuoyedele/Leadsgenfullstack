import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service';
import { CreditsService } from '../../credits/credits.service';
import { GooglePlacesService } from '../services/google-places.service';
import { DirectoryFactoryService } from '../../directories/services/directory-factory.service';
import { QUEUES } from '../queues';
import * as crypto from 'crypto';

interface ScrapeJobData {
  jobId: string;
  organizationId: string;
  keywords: string[];
  location: string;
  source?: 'google_places' | 'yellowpages' | 'bbb';
  filters?: Record<string, any>;
  resuming?: boolean;
}

@Processor(QUEUES.SCRAPE)
export class ScrapeProcessor extends WorkerHost {
  private readonly logger = new Logger(ScrapeProcessor.name);

  constructor(
    private prisma: PrismaService,
    private creditsService: CreditsService,
    private googlePlaces: GooglePlacesService,
    private directoryFactory: DirectoryFactoryService,
    @InjectQueue(QUEUES.ENRICH) private enrichQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<ScrapeJobData>): Promise<any> {
    const { jobId, organizationId, keywords, location, source = 'google_places', filters, resuming } = job.data;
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
      if (this.directoryFactory.isDirectorySource(source)) {
        return await this.processDirectoryScrape(job.data);
      } else {
        return await this.processGooglePlacesScrape(job.data);
      }
    } catch (error) {
      this.logger.error(`Job ${jobId} failed:`, error);

      await this.prisma.scrapeJob.update({
        where: { id: jobId },
        data: {
          status: 'failed',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        },
      });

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
          phone: lead.phone,
          email: lead.email,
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
    
    let totalLeadsFound = 0;
    let creditsUsed = 0;

    // Get existing leads to check for duplicates
    const existingPlaceIds = new Set(
      (
        await this.prisma.lead.findMany({
          where: { organizationId, placeId: { not: null } },
          select: { placeId: true },
        })
      ).map((l) => l.placeId),
    );

    // Process each keyword
    for (let i = 0; i < keywords.length; i++) {
      const keyword = keywords[i];

      // Check if job was paused
      const currentJob = await this.prisma.scrapeJob.findUnique({
        where: { id: jobId },
      });
      if (currentJob?.status === 'paused' || currentJob?.status === 'canceled') {
        this.logger.log(`Job ${jobId} was paused/canceled, stopping`);
        break;
      }

      this.logger.log(`Searching: "${keyword}" in "${location}"`);

      // Fetch from Google Places
      const places = await this.googlePlaces.textSearch(keyword, location);

      for (const place of places) {
        // Skip duplicates
        if (place.place_id && existingPlaceIds.has(place.place_id)) {
          continue;
        }

        // Get place details
        const details = await this.googlePlaces.getDetails(place.place_id);

        // Generate dedupe hash
        const dedupeHash = this.generateDedupeHash(
          place.place_id,
          details?.phone,
          details?.email,
        );

        // Check for existing dedupe
        const existing = await this.prisma.lead.findFirst({
          where: { organizationId, dedupeHash },
        });
        if (existing) continue;

        // Create lead
        const lead = await this.prisma.lead.create({
          data: {
            organizationId,
            jobId,
            name: place.name,
            category: keyword,
            address: place.formatted_address,
            placeId: place.place_id,
            rating: place.rating,
            reviewCount: place.user_ratings_total,
            latitude: place.geometry?.location?.lat,
            longitude: place.geometry?.location?.lng,
            phone: details?.phone,
            website: details?.website,
            source: 'google_places',
            dedupeHash,
            rawData: { place, details },
          },
        });

        totalLeadsFound++;
        creditsUsed++;
        existingPlaceIds.add(place.place_id);

        // Queue enrichment if has website
        if (details?.website) {
          await this.enrichQueue.add(
            'enrich',
            {
              leadId: lead.id,
              organizationId,
              website: details.website,
            },
            { delay: 1000 },
          );
        }

        // Update progress
        const progress = Math.round(((i + 1) / keywords.length) * 100);
        await this.prisma.scrapeJob.update({
          where: { id: jobId },
          data: {
            leadsFound: totalLeadsFound,
            creditsUsed,
            progress,
          },
        });

        // Small delay to respect rate limits
        await this.delay(500);
      }
    }

    // Finalize job
    await this.finalizeJob(jobId, organizationId, totalLeadsFound, creditsUsed);
    return { leadsFound: totalLeadsFound };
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
