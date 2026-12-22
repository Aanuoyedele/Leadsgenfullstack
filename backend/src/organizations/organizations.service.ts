import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreditsService } from '../credits/credits.service';

@Injectable()
export class OrganizationsService {
  constructor(
    private prisma: PrismaService,
    private credits: CreditsService,
  ) {}

  async findById(id: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id },
      include: {
        creditBalance: true,
        subscription: {
          include: { plan: true },
        },
      },
    });

    if (!org) {
      throw new NotFoundException('Organization not found');
    }

    return org;
  }

  async getMembers(organizationId: string) {
    return this.prisma.membership.findMany({
      where: { organizationId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            avatarUrl: true,
            lastLoginAt: true,
          },
        },
      },
    });
  }

  async updateSettings(organizationId: string, settings: Record<string, any>) {
    return this.prisma.organization.update({
      where: { id: organizationId },
      data: { settings },
    });
  }

  async getStats(organizationId: string) {
    const [totalJobs, totalLeads, balance] = await Promise.all([
      this.prisma.scrapeJob.count({ where: { organizationId } }),
      this.prisma.lead.count({ where: { organizationId } }),
      // Same source as /credits, so admin accounts report as unlimited here too.
      this.credits.getBalance(organizationId),
    ]);

    return {
      totalJobs,
      totalLeads,
      availableCredits: balance.available,
      reservedCredits: balance.reserved,
      unlimitedCredits: balance.unlimited,
    };
  }

  /**
   * Everything the overview screen needs in one round trip. All figures are real
   * aggregates over the organization's own jobs and leads.
   */
  async getDashboard(organizationId: string) {
    const org = { organizationId };
    const now = new Date();
    const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const today = startOfDay(now);
    const trendStart = new Date(today.getTime() - 13 * 86_400_000);
    const weekAgo = new Date(today.getTime() - 6 * 86_400_000);
    const twoWeeksAgo = new Date(today.getTime() - 13 * 86_400_000);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    // Every lead count in one pass; each separate count() is a network round trip.
    const countsQuery = this.prisma.$queryRaw<Record<string, bigint>[]>(Prisma.sql`
      SELECT
        count(*)                                                   AS total,
        count(phone)                                               AS "withPhone",
        count(email)                                               AS "withEmail",
        count(*) FILTER (WHERE "emailStatus" = 'valid')            AS "verifiedEmail",
        count(*) FILTER (WHERE website IS NULL)                    AS "noWebsite",
        count(*) FILTER (WHERE "enrichmentStatus" = 'enriched')    AS enriched,
        count(*) FILTER (WHERE "enrichmentStatus" = 'pending')     AS "pendingEnrichment",
        count(*) FILTER (WHERE "createdAt" >= ${monthStart})       AS "monthLeads",
        count(*) FILTER (WHERE "createdAt" >= ${monthStart} AND "enrichmentStatus" = 'enriched') AS "monthEnriched",
        round(avg("aiScore"))                                      AS "avgFit"
      FROM leads
      WHERE "organizationId" = ${organizationId}
    `);

    const [countRows, nicheRows, jobStatus, recentJobs, trendLeads, monthJobs, recentLeads, balance] = await Promise.all([
      countsQuery,
      this.prisma.lead.groupBy({
        by: ['category'],
        where: { ...org, category: { not: null } },
        _count: { _all: true },
        orderBy: { _count: { category: 'desc' } },
        take: 5,
      }),
      this.prisma.scrapeJob.groupBy({ by: ['status'], where: org, _count: { _all: true } }),
      this.prisma.scrapeJob.findMany({
        where: org,
        orderBy: { createdAt: 'desc' },
        take: 12,
        select: {
          id: true, keywords: true, location: true, country: true, source: true, status: true,
          progress: true, leadsFound: true, leadsEnriched: true, createdAt: true,
        },
      }),
      this.prisma.lead.findMany({
        where: { ...org, createdAt: { gte: trendStart } },
        select: { createdAt: true },
      }),
      this.prisma.scrapeJob.findMany({
        where: { ...org, createdAt: { gte: monthStart } },
        select: { createdAt: true },
      }),
      this.prisma.lead.findMany({
        where: org,
        orderBy: { createdAt: 'desc' },
        take: 6,
        select: { id: true, name: true, category: true, aiScore: true, website: true, createdAt: true },
      }),
      this.credits.getBalance(organizationId),
    ]);

    const n = (k: string) => Number(countRows[0]?.[k] ?? 0);
    const total = n('total');
    const niches = nicheRows.map((r) => ({ label: r.category as string, count: r._count._all }));

    // Leads per day for the last 14 days (local server time).
    const trend = Array.from({ length: 14 }, (_, i) => {
      const day = new Date(trendStart.getTime() + i * 86_400_000);
      return { date: day.toISOString().slice(0, 10), leads: 0 };
    });
    for (const l of trendLeads) {
      const idx = Math.floor((startOfDay(l.createdAt).getTime() - trendStart.getTime()) / 86_400_000);
      if (idx >= 0 && idx < 14) trend[idx].leads++;
    }
    const thisWeek = trendLeads.filter((l) => l.createdAt >= weekAgo).length;
    const lastWeek = trendLeads.filter((l) => l.createdAt >= twoWeeksAgo && l.createdAt < weekAgo).length;

    // Phone and email coverage per search, oldest first, for the two-line chart.
    // Three grouped counts instead of three queries per search.
    const candidateIds = recentJobs.filter((j) => j.leadsFound > 0).map((j) => j.id);
    const byJob = { ...org, jobId: { in: candidateIds } };
    const [allByJob, phoneByJob, emailByJob] = candidateIds.length
      ? await Promise.all([
          this.prisma.lead.groupBy({ by: ['jobId'], where: byJob, _count: { _all: true } }),
          this.prisma.lead.groupBy({ by: ['jobId'], where: { ...byJob, phone: { not: null } }, _count: { _all: true } }),
          this.prisma.lead.groupBy({ by: ['jobId'], where: { ...byJob, email: { not: null } }, _count: { _all: true } }),
        ])
      : [[], [], []];
    const countFor = (rows: { jobId: string | null; _count: { _all: number } }[], id: string) =>
      rows.find((r) => r.jobId === id)?._count._all ?? 0;
    const coverage = recentJobs
      .filter((j) => countFor(allByJob, j.id) > 0)
      .slice(0, 8)
      .reverse()
      .map((j) => {
        const n = countFor(allByJob, j.id);
        return {
          label: j.keywords.join(', ') || 'Search',
          leads: n,
          phoneRate: Math.round((countFor(phoneByJob, j.id) / n) * 100),
          emailRate: Math.round((countFor(emailByJob, j.id) / n) * 100),
        };
      });

    const statusCount = (...s: string[]) =>
      jobStatus.filter((g) => s.includes(g.status)).reduce((a, g) => a + g._count._all, 0);

    const searchesByDay: Record<number, number> = {};
    for (const j of monthJobs) {
      const d = j.createdAt.getDate();
      searchesByDay[d] = (searchesByDay[d] ?? 0) + 1;
    }

    return {
      credits: { unlimited: balance.unlimited, available: balance.available },
      leads: {
        total,
        withPhone: n('withPhone'),
        withEmail: n('withEmail'),
        verifiedEmail: n('verifiedEmail'),
        noWebsite: n('noWebsite'),
        enriched: n('enriched'),
        pendingEnrichment: n('pendingEnrichment'),
      },
      month: { leads: n('monthLeads'), enriched: n('monthEnriched') },
      jobs: {
        total: statusCount('pending', 'queued', 'running', 'paused', 'completed', 'failed', 'canceled'),
        completed: statusCount('completed'),
        active: statusCount('pending', 'queued', 'running'),
        paused: statusCount('paused'),
        failed: statusCount('failed', 'canceled'),
      },
      trend: { days: trend, thisWeek, lastWeek },
      coverage,
      niches,
      avgFit: n('avgFit'),
      recentJobs,
      recentLeads,
      calendar: { year: now.getFullYear(), month: now.getMonth(), today: now.getDate(), searchesByDay },
    };
  }
}
