import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service';
import { AIEnrichService } from '../services/ai-enrich.service';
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
  ) {
    super();
  }

  async process(job: Job<EnrichJobData>): Promise<any> {
    const { leadId, website } = job.data;
    this.logger.log(`Enriching lead ${leadId}`);

    try {
      const lead = await this.prisma.lead.findUnique({
        where: { id: leadId },
      });

      if (!lead) {
        throw new Error('Lead not found');
      }

      // Fetch and extract from website
      const enrichmentData = await this.aiEnrich.enrichFromWebsite(website || lead.website);

      // Save enrichment
      await this.prisma.leadEnrichment.create({
        data: {
          leadId,
          extractedEmails: enrichmentData.emails || [],
          extractedPhones: enrichmentData.phones || [],
          socialLinks: enrichmentData.socialLinks,
          businessSummary: enrichmentData.summary,
          nicheClassification: enrichmentData.niche,
          qualityScore: enrichmentData.score,
          source: enrichmentData.source,
          rawResponse: enrichmentData.raw,
        },
      });

      // Update lead
      await this.prisma.lead.update({
        where: { id: leadId },
        data: {
          email: enrichmentData.emails?.[0] || lead.email,
          phone: enrichmentData.phones?.[0] || lead.phone,
          aiScore: enrichmentData.score,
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

      this.logger.log(`Lead ${leadId} enriched successfully`);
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
