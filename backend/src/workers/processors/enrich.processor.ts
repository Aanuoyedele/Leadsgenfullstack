import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AIEnrichService } from '../services/ai-enrich.service';
import { SocialResearchService } from '../services/social-research.service';
import { EmailVerifyService, EmailVerification } from '../services/email-verify.service';
import { HunterService } from '../../sources/hunter.service';
import { formatPhone } from '../../common/phone';
import { DecisionMaker } from '../../sources/source.types';
import { computeLeadScore } from '../../common/lead-scoring';
import { normalizeFilters } from '../../common/job-filters';
import { rankEmails } from '../../common/email-extract';
import { QUEUES } from '../queues';

interface EnrichJobData {
  leadId: string;
  organizationId: string;
  website?: string;
}

@Processor(QUEUES.ENRICH)
export class EnrichProcessor extends WorkerHost {
  private readonly logger = new Logger(EnrichProcessor.name);

  constructor(
    private prisma: PrismaService,
    private aiEnrich: AIEnrichService,
    private socialResearch: SocialResearchService,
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

      // No site to crawl: these are the ICP leads, and their profiles can only
      // be found by searching the web. Grounded + verified — see the service.
      let researchNote: string | undefined;
      if (!targetSite) {
        const research = await this.socialResearch.research({
          name: lead.name,
          address: lead.address,
          category: lead.category,
        });

        researchNote = research.skippedReason;

        if (research.links.length > 0) {
          Object.assign(
            enrichmentData.socialLinks,
            SocialResearchService.toSocialLinks(research.links),
          );
          enrichmentData.source = 'web_search';
          enrichmentData.raw = { research: research.links };
        }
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
