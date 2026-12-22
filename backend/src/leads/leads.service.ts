import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { computeLeadScore } from '../common/lead-scoring';

/**
 * Fallback score for leads that have not been enriched yet (enrichment stores
 * the real one in aiScore, using the job's scoring profile). Same rules as the
 * enrichment score — see src/common/lead-scoring.ts.
 */
export function scoreLead(lead: {
  website?: string | null;
  phone?: string | null;
  email?: string | null;
  emailStatus?: string | null;
  emailType?: string | null;
  reviewCount?: number | null;
  rating?: unknown;
  aiScore?: number | null;
  enrichments?: Array<{ socialLinks?: unknown }>;
}): number {
  if (lead.aiScore != null) return lead.aiScore;
  const socials = lead.enrichments?.[0]?.socialLinks;
  const socialCount = socials && typeof socials === 'object' ? Object.keys(socials).length : 0;
  return computeLeadScore({ ...lead, socialCount }).score;
}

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
      /** Only leads whose email domain was verified to accept mail. */
      verifiedEmail?: boolean;
      hasPhone?: boolean;
      /** Tri-state: true = has a real site, false = none, undefined = either. */
      hasWebsite?: boolean;
      hasSocial?: boolean;
      minRating?: number;
      minReviews?: number;
      jobId?: string;
      /** ISO country code, e.g. GB. */
      country?: string;
      sort?: 'recent' | 'quality' | 'priority';
      /** Research priorities to include, e.g. ['A','B']. */
      priority?: string[];
    } = {},
  ) {
    const {
      page = 1,
      limit = 50,
      search,
      hasEmail,
      verifiedEmail,
      hasPhone,
      hasWebsite,
      hasSocial,
      minRating,
      minReviews,
      jobId,
      country,
      sort = 'recent',
      priority,
    } = options;
    const skip = (page - 1) * limit;

    const where: any = { organizationId };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { address: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (hasEmail !== undefined) {
      where.email = hasEmail ? { not: null } : null;
    }

    if (verifiedEmail) {
      where.emailStatus = 'valid';
    }

    if (country) {
      where.country = country.toUpperCase();
    }

    if (hasPhone !== undefined) {
      where.phone = hasPhone ? { not: null } : null;
    }

    // Social URLs are never stored in `website` (the scraper routes them to an
    // enrichment record), so this is a clean "has a real site" test.
    if (hasWebsite !== undefined) {
      where.website = hasWebsite ? { not: null } : null;
    }

    if (hasSocial !== undefined) {
      where.enrichments = hasSocial
        ? { some: { socialLinks: { not: Prisma.DbNull } } }
        : { none: { socialLinks: { not: Prisma.DbNull } } };
    }

    if (minRating) {
      where.rating = { gte: minRating };
    }

    if (minReviews) {
      where.reviewCount = { gte: minReviews };
    }

    if (jobId) {
      where.jobId = jobId;
    }

    if (priority?.length) {
      where.priority = { in: priority };
    }

    // Enriched leads carry a stored fit score; unenriched ones sort after them,
    // ordered by the old heuristic (no website first, then most reviews).
    const orderBy: any[] =
      sort === 'quality'
        ? [
            { aiScore: { sort: 'desc', nulls: 'last' } },
            { website: { sort: 'asc', nulls: 'first' } },
            { reviewCount: { sort: 'desc', nulls: 'last' } },
            { createdAt: 'desc' },
          ]
        : sort === 'priority'
          ? [
              // 'A' < 'B' < 'C' < 'no_footprint' < 'off_target' alphabetically.
              { priority: { sort: 'asc', nulls: 'last' } },
              { aiScore: { sort: 'desc', nulls: 'last' } },
              { reviewCount: { sort: 'desc', nulls: 'last' } },
              { createdAt: 'desc' },
            ]
          : [{ createdAt: 'desc' }];

    const [leads, total] = await Promise.all([
      this.prisma.lead.findMany({
        where,
        orderBy,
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
      leads: leads.map((lead) => ({ ...lead, qualityScore: scoreLead(lead) })),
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
    const [total, withEmail, withPhone, enriched, withoutWebsite, withSocial] =
      await Promise.all([
        this.prisma.lead.count({ where: { organizationId } }),
        this.prisma.lead.count({ where: { organizationId, email: { not: null } } }),
        this.prisma.lead.count({ where: { organizationId, phone: { not: null } } }),
        this.prisma.lead.count({ where: { organizationId, enrichmentStatus: 'enriched' } }),
        this.prisma.lead.count({ where: { organizationId, website: null } }),
        this.prisma.lead.count({
          where: {
            organizationId,
            enrichments: { some: { socialLinks: { not: Prisma.DbNull } } },
          },
        }),
      ]);

    return {
      total,
      withEmail,
      withPhone,
      enriched,
      withoutWebsite,
      withSocial,
      emailRate: total > 0 ? Math.round((withEmail / total) * 100) : 0,
      phoneRate: total > 0 ? Math.round((withPhone / total) * 100) : 0,
      // The share of the list that matches the ICP: no site yet.
      noWebsiteRate: total > 0 ? Math.round((withoutWebsite / total) * 100) : 0,
    };
  }
}
