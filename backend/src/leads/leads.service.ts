import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class LeadsService {
  constructor(private prisma: PrismaService) {}

  async findAll(
    organizationId: string,
    options: {
      page?: number;
      limit?: number;
      search?: string;
      hasEmail?: boolean;
      hasPhone?: boolean;
      minRating?: number;
      jobId?: string;
    } = {},
  ) {
    const { page = 1, limit = 50, search, hasEmail, hasPhone, minRating, jobId } = options;
    const skip = (page - 1) * limit;

    const where: any = { organizationId };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { address: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (hasEmail) {
      where.email = { not: null };
    }

    if (hasPhone) {
      where.phone = { not: null };
    }

    if (minRating) {
      where.rating = { gte: minRating };
    }

    if (jobId) {
      where.jobId = jobId;
    }

    const [leads, total] = await Promise.all([
      this.prisma.lead.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          enrichments: {
            take: 1,
            orderBy: { createdAt: 'desc' },
          },
        },
      }),
      this.prisma.lead.count({ where }),
    ]);

    return {
      leads,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(organizationId: string, leadId: string) {
    const lead = await this.prisma.lead.findFirst({
      where: { id: leadId, organizationId },
      include: {
        enrichments: true,
        job: {
          select: { id: true, keywords: true, location: true },
        },
      },
    });

    if (!lead) {
      throw new NotFoundException('Lead not found');
    }

    return lead;
  }

  async update(organizationId: string, leadId: string, data: any) {
    const lead = await this.findOne(organizationId, leadId);

    return this.prisma.lead.update({
      where: { id: leadId },
      data: {
        name: data.name,
        email: data.email,
        phone: data.phone,
        category: data.category,
        niche: data.niche,
      },
    });
  }

  async delete(organizationId: string, leadId: string) {
    await this.findOne(organizationId, leadId);

    await this.prisma.lead.delete({
      where: { id: leadId },
    });

    return { success: true };
  }

  async getStats(organizationId: string) {
    const [total, withEmail, withPhone, enriched] = await Promise.all([
      this.prisma.lead.count({ where: { organizationId } }),
      this.prisma.lead.count({ where: { organizationId, email: { not: null } } }),
      this.prisma.lead.count({ where: { organizationId, phone: { not: null } } }),
      this.prisma.lead.count({ where: { organizationId, enrichmentStatus: 'enriched' } }),
    ]);

    return {
      total,
      withEmail,
      withPhone,
      enriched,
      emailRate: total > 0 ? Math.round((withEmail / total) * 100) : 0,
      phoneRate: total > 0 ? Math.round((withPhone / total) * 100) : 0,
    };
  }
}
