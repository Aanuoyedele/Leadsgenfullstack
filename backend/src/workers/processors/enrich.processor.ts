import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AIEnrichService } from '../services/ai-enrich.service';
import { BusinessResearchService, BusinessResearchResult } from '../services/business-research.service';
import {
  classifyRegisteredAddress,
  derivePriority,
  deriveWebsiteNeed,
  fallbackPitch,
  isBookingPage,
  bookingPlatformOf,
  looksLikeVirtualOffice,
  ResearchDetails,
} from '../../common/research';
import { countryConfig } from '../../common/countries';
import { EmailVerifyService, EmailVerification } from '../services/email-verify.service';
import { HunterService } from '../../sources/hunter.service';
import { formatPhone } from '../../common/phone';
import { DecisionMaker } from '../../sources/source.types';
import { computeLeadScore } from '../../common/lead-scoring';
import { normalizeFilters } from '../../common/job-filters';
import { rankEmails } from '../../common/email-extract';
import { QUEUES, WORKER_OPTIONS } from '../queues';

interface EnrichJobData {
  leadId: string;
  organizationId: string;
  website?: string;
}

@Processor(QUEUES.ENRICH, WORKER_OPTIONS)
export class EnrichProcessor extends WorkerHost {
  private readonly logger = new Logger(EnrichProcessor.name);

  constructor(
    private prisma: PrismaService,
    private aiEnrich: AIEnrichService,
    private businessResearch: BusinessResearchService,
    private emailVerify: EmailVerifyService,
    private hunter: HunterService,
  ) {
    super();
  }

  async process(job: Job<EnrichJobData>): Promise<any> {
    const { leadId, website } = job.data;
    this.logger.log(`Enriching lead ${leadId}`);

    try {
      const lead = await this.prisma.lead.findUnique({
        where: { id: leadId },
        include: {
          job: { select: { filters: true } },
          // Social links recorded at scrape time (Places "website" that was a profile).
          enrichments: { select: { socialLinks: true } },
        },
      });

      if (!lead) {
        throw new Error('Lead not found');
      }

      const targetSite = website || lead.website || undefined;

      // Crawl the homepage plus contact/about/team pages.
      const enrichmentData = await this.aiEnrich.enrichFromWebsite(targetSite);

      // Leads with no site of their own (the ICP) and registry leads (whose
      // registered office says little about how they trade) get desk research:
      // trading name, booking pages, socials, website need. Grounded + verified.
      const isRegistry = lead.source === 'companies_house' || lead.source === 'abn_lookup';
      const ownSite = targetSite && !isBookingPage(targetSite) ? targetSite : undefined;
      let researchNote: string | undefined;
      let research: BusinessResearchResult | null = null;
      if (!ownSite || isRegistry) {
        research = await this.businessResearch.research({
          name: lead.name,
          category: lead.category,
          address: lead.address,
          isRegistry,
          countryName: lead.country ? countryConfig(lead.country).name : null,
          registrationNumber: lead.registrationNumber,
          incorporatedOn: lead.incorporatedOn,
          website: lead.website,
        });
        researchNote = research.skipped;

        if (Object.keys(research.socialLinks).length > 0) {
          Object.assign(enrichmentData.socialLinks, research.socialLinks);
          enrichmentData.source = 'web_search';
        }
        enrichmentData.raw = { ...(enrichmentData.raw ?? {}), research };
        // Feed public business contacts into the normal verification below.
        if (research.email) enrichmentData.emails.push(research.email);
        if (research.phone) enrichmentData.phones.unshift(research.phone);
      }

      // Verify every candidate (an existing lead email included) and keep the
      // best deliverable one rather than simply the first one found.
      const candidates = rankEmails(
        [...enrichmentData.emails, ...(lead.email ? [lead.email] : [])],
        targetSite,
      );
      const verified = await this.emailVerify.verifyAll(candidates);
      let best: EmailVerification | null = verified.find((v) => v.status !== 'invalid') ?? null;
      let emailSource: string | null = !best
        ? null
        : enrichmentData.emails.includes(best.email)
          ? 'website'
          : research?.email === best.email
            ? 'research'
            : lead.emailSource ?? 'directory';

      // No named person found on the site: ask Hunter who works there. For
      // registry leads with known directors, look up a director directly.
      let decisionMakers: DecisionMaker[] = Array.isArray(lead.decisionMakers)
        ? (lead.decisionMakers as unknown as DecisionMaker[])
        : [];
      const domain = domainOf(targetSite);
      let hunterChecks: EmailVerification[] = [];
      if (this.hunter.enabled && domain && (!best || best.type === 'role')) {
        const director = decisionMakers.find((d) => d.name && !d.email);
        const contacts = director
          ? [await this.hunter.emailFinder(domain, director.name)].filter(
              (c): c is NonNullable<typeof c> => !!c,
            )
          : await this.hunter.domainSearch(domain);

        hunterChecks = await this.emailVerify.verifyAll(contacts.map((c) => c.email));
        const hunterBest = hunterChecks.find((v) => v.status !== 'invalid' && v.type === 'personal');
        if (hunterBest) {
          best = hunterBest;
          emailSource = 'hunter';
        }

        // Attach what Hunter knows about people to the lead's decision makers.
        for (const c of contacts) {
          const fullName = [c.firstName, c.lastName].filter(Boolean).join(' ');
          const match = decisionMakers.find(
            (d) => (director && d === director) || (fullName && d.name.toLowerCase() === fullName.toLowerCase()),
          );
          if (match) match.email = c.email;
          else if (fullName && c.type === 'personal' && decisionMakers.length < 5) {
            decisionMakers.push({ name: fullName, role: c.position, email: c.email });
          }
        }
      }

      const socialCount = new Set([
        ...Object.keys(enrichmentData.socialLinks || {}),
        ...lead.enrichments.flatMap((e) =>
          e.socialLinks && typeof e.socialLinks === 'object' ? Object.keys(e.socialLinks) : [],
        ),
      ]).size;

      const phone = lead.phone || formatPhone(enrichmentData.phones?.[0], lead.country) || null;
      const { scoringProfile } = normalizeFilters(lead.job?.filters);
      const fit = computeLeadScore(
        {
          website: lead.website,
          rating: lead.rating,
          reviewCount: lead.reviewCount,
          phone,
          email: best?.email ?? null,
          emailStatus: best?.status ?? null,
          emailType: best?.type ?? null,
          socialCount,
          signals: enrichmentData.signals ?? null,
        },
        scoringProfile,
      );

      // Research classification, for every lead (researched or not).
      const foundSite = research?.website && !lead.website ? research.website : null;
      const bookingUrl =
        research?.bookingUrl ?? (lead.website && isBookingPage(lead.website) ? lead.website : null);
      const websiteNeed = deriveWebsiteNeed({
        website: lead.website ?? foundSite,
        bookingUrl,
        signals: enrichmentData.signals ?? null,
        weakSite: research?.websiteWeak,
      });
      const ranResearch = !!research && !research.skipped;
      const tradingStatus = research?.tradingStatus ?? (isRegistry ? 'unclear' : 'trading');
      const matchConfidence = research?.matchConfidence ?? (isRegistry ? 'none' : 'confirmed');
      const registeredAddressType = !isRegistry
        ? null
        : looksLikeVirtualOffice(lead.address)
          ? 'virtual_office'
          : research?.registeredAddressType && research.registeredAddressType !== 'unknown'
            ? research.registeredAddressType
            : classifyRegisteredAddress(lead.address, research?.tradingAddress);
      const priority = derivePriority({
        offTarget: research?.offTarget,
        tradingStatus,
        websiteNeed,
        matchConfidence,
        registeredAddressType: registeredAddressType ?? 'shop',
        incorporatedOn: lead.incorporatedOn,
        reachable: !!(phone || best?.email || socialCount > 0 || bookingUrl),
      });
      const bookingPlatform = bookingPlatformOf(bookingUrl);
      const pitchAngle =
        research?.pitchAngle ??
        (priority === 'off_target' ? null : fallbackPitch({ websiteNeed, bookingPlatform, category: lead.category }));
      const researchDetails: ResearchDetails = {
        note: research?.note ?? research?.offTargetReason,
        evidence: research?.evidence,
        sources: research?.sources?.length ? research.sources : undefined,
        reviews: research?.reviews,
        hours: research?.hours,
        skipReason: research?.skipped,
      };

      // Save enrichment
      await this.prisma.leadEnrichment.create({
        data: {
          leadId,
          extractedEmails: enrichmentData.emails || [],
          extractedPhones: enrichmentData.phones || [],
          socialLinks: enrichmentData.socialLinks,
          businessSummary: enrichmentData.summary ?? researchNote,
          nicheClassification: enrichmentData.niche,
          qualityScore: fit.score,
          source: enrichmentData.source,
          rawResponse: {
            ...(enrichmentData.raw ?? {}),
            pagesCrawled: enrichmentData.pagesCrawled,
            emailChecks: verified,
            ...(hunterChecks.length ? { hunterChecks } : {}),
          } as unknown as Prisma.InputJsonValue,
        },
      });

      // Update lead
      await this.prisma.lead.update({
        where: { id: leadId },
        data: {
          email: best?.email ?? null,
          emailStatus: best?.status ?? null,
          emailType: best?.type ?? null,
          emailSource,
          decisionMakers: decisionMakers.length
            ? (decisionMakers as unknown as Prisma.InputJsonValue)
            : Prisma.DbNull,
          phone,
          aiScore: fit.score,
          scoreReasons: fit.reasons as unknown as Prisma.InputJsonValue,
          websiteSignals: enrichmentData.signals
            ? (enrichmentData.signals as unknown as Prisma.InputJsonValue)
            : Prisma.DbNull,
          niche: enrichmentData.niche,
          website: foundSite ?? undefined,
          tradingName: research?.tradingName ?? undefined,
          tradingAddress: isRegistry ? research?.tradingAddress ?? undefined : lead.address,
          registeredAddressType,
          tradingStatus,
          websiteNeed,
          matchConfidence,
          priority,
          bookingUrl,
          bookingPlatform,
          pitchAngle,
          research: researchDetails as unknown as Prisma.InputJsonValue,
          researchedAt: ranResearch ? new Date() : undefined,
          enrichmentStatus: 'enriched',
          enrichedAt: new Date(),
        },
      });

      // Update job enrichment count
      if (lead.jobId) {
        await this.prisma.scrapeJob.update({
          where: { id: lead.jobId },
          data: { leadsEnriched: { increment: 1 } },
        });
      }

      this.logger.log(
        `Lead ${leadId} enriched: score ${fit.score} (${fit.profile}), ` +
          `${enrichmentData.pagesCrawled.length} pages, email ${best ? best.status : 'none'}`,
      );
      return { success: true };
    } catch (error) {
      this.logger.error(`Failed to enrich lead ${leadId}:`, error);

      await this.prisma.lead.update({
        where: { id: leadId },
        data: { enrichmentStatus: 'failed' },
      });

      throw error;
    }
  }
}

function domainOf(url?: string): string | null {
  if (!url) return null;
  try {
    return new URL(url.startsWith('http') ? url : `https://${url}`).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}
