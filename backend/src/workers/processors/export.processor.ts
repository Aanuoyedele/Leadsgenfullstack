import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service';
import { QUEUES, WORKER_OPTIONS } from '../queues';
import * as XLSX from 'xlsx';

interface ExportJobData {
  exportId: string;
  organizationId: string;
  jobId?: string;
  listId?: string;
  format: 'csv' | 'xlsx';
}

@Processor(QUEUES.EXPORT, WORKER_OPTIONS)
export class ExportProcessor extends WorkerHost {
  private readonly logger = new Logger(ExportProcessor.name);

  constructor(private prisma: PrismaService) {
    super();
  }

  async process(job: Job<ExportJobData>): Promise<any> {
    const { exportId, organizationId, jobId, listId, format } = job.data;
    this.logger.log(`Processing export ${exportId}`);

    try {
      // Update status
      await this.prisma.export.update({
        where: { id: exportId },
        data: { status: 'processing' },
      });

      // Fetch leads
      let leads;
      if (jobId) {
        leads = await this.prisma.lead.findMany({
          where: { jobId, organizationId },
          include: { enrichments: true },
        });
      } else if (listId) {
        const listLeads = await this.prisma.savedListLead.findMany({
          where: { listId },
          include: { lead: { include: { enrichments: true } } },
        });
        leads = listLeads.map((ll) => ll.lead);
      } else {
        leads = await this.prisma.lead.findMany({
          where: { organizationId },
          include: { enrichments: true },
          take: 10000, // Limit
        });
      }

      // Transform to export format
      const exportData = leads.map((lead) => ({
        'Business Name': lead.name,
        Category: lead.category || '',
        Address: lead.address || '',
        Phone: lead.phone || '',
        Email: lead.email || '',
        Website: lead.website || '',
        Rating: lead.rating?.toString() || '',
        Reviews: lead.reviewCount?.toString() || '',
        'AI Score': lead.aiScore?.toString() || '',
        Niche: lead.niche || '',
        'Place ID': lead.placeId || '',
        Priority: lead.priority || '',
        'Trading Name': lead.tradingName || '',
        'Website Need': (lead.websiteNeed || '').replace(/_/g, ' '),
        'Booking Page': lead.bookingUrl || '',
        Instagram: socialOf(lead, 'instagram'),
        Facebook: socialOf(lead, 'facebook'),
        'Match Confidence': (lead.matchConfidence || '').replace(/_/g, ' '),
        'Pitch Angle': lead.pitchAngle || '',
        'Company Number': lead.registrationNumber || '',
        'Contact Rule': lead.contactRestriction || '',
      }));

      // Generate file
      let fileContent: Buffer;
      let contentType: string;
      let extension: string;

      // Define headers explicitly to handle empty data case
      const headers = [
        'Business Name',
        'Category',
        'Address',
        'Phone',
        'Email',
        'Website',
        'Rating',
        'Reviews',
        'AI Score',
        'Niche',
        'Place ID',
        'Priority',
        'Trading Name',
        'Website Need',
        'Booking Page',
        'Instagram',
        'Facebook',
        'Match Confidence',
        'Pitch Angle',
        'Company Number',
        'Contact Rule',
      ];

      if (format === 'xlsx') {
        const worksheet = XLSX.utils.json_to_sheet(exportData.length > 0 ? exportData : []);
        // Add headers even if empty
        if (exportData.length === 0) {
          XLSX.utils.sheet_add_aoa(worksheet, [headers], { origin: 'A1' });
        }
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Leads');
        fileContent = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
        contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
        extension = 'xlsx';
      } else {
        // CSV export with explicit headers
        const csvRows = [
          headers.join(','),
          ...exportData.map((row) =>
            headers
              .map((h) => {
                const val = (row as any)[h] || '';
                return val.includes(',') || val.includes('"')
                  ? `"${val.replace(/"/g, '""')}"`
                  : val;
              })
              .join(','),
          ),
        ];
        fileContent = Buffer.from(csvRows.join('\n'), 'utf-8');
        contentType = 'text/csv';
        extension = 'csv';
      }

      // For now, store as base64 in DB (in production, upload to S3)
      // TODO: Replace with S3 upload
      const fileUrl = `data:${contentType};base64,${fileContent.toString('base64')}`;

      // Update export record
      await this.prisma.export.update({
        where: { id: exportId },
        data: {
          status: 'completed',
          fileUrl,
          fileSizeBytes: fileContent.length,
          rowCount: exportData.length,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        },
      });

      this.logger.log(`Export ${exportId} completed: ${exportData.length} rows`);
      return { success: true, rows: exportData.length };
    } catch (error) {
      this.logger.error(`Export ${exportId} failed:`, error);

      await this.prisma.export.update({
        where: { id: exportId },
        data: { status: 'failed' },
      });

      throw error;
    }
  }
}

/** First social profile of a platform recorded on any enrichment. */
function socialOf(lead: { enrichments?: Array<{ socialLinks: unknown }> }, platform: string): string {
  for (const e of lead.enrichments ?? []) {
    const links = e.socialLinks as Record<string, string> | null;
    if (links && typeof links === 'object' && links[platform]) return links[platform];
  }
  return '';
}
