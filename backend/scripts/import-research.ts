/**
 * Imports a desk-research file (see prisma/data/*.json) as one completed
 * "search" with fully researched leads.
 *
 *   npx ts-node --transpile-only scripts/import-research.ts <file.json> <account-email>
 *
 * Re-runnable: leads are matched on a stable hash, so a second run updates
 * them instead of duplicating, and reuses the same search.
 */
import 'dotenv/config';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { Prisma, PrismaClient } from '@prisma/client';
import { bookingPlatformOf, ResearchDetails } from '../src/common/research';
import { contactRestrictionFor } from '../src/common/compliance';

interface Row {
  name: string;
  priority: string;
  tradingName?: string;
  category?: string | null;
  area?: string;
  tradingAddress?: string;
  phone?: string;
  email?: string;
  website?: string;
  websiteWeak?: boolean;
  bookingUrl?: string;
  bookingPlatform?: string;
  instagram?: string;
  facebook?: string;
  tiktok?: string;
  reviews?: string;
  hours?: string;
  tradingStatus: string;
  websiteNeed: string;
  matchConfidence?: string;
  registeredAddressType?: string;
  registrationNumber?: string;
  companyStatus?: string;
  incorporatedOn?: string;
  companyNotes?: string;
  note?: string;
  pitchAngle?: string | null;
  evidence?: string;
  sources?: string[];
  skipReason?: string;
}

interface ResearchFile {
  title: string;
  researchedAt: string;
  job: { keywords: string[]; location: string; source: string; country: string };
  leads: Row[];
}

const prisma = new PrismaClient();

async function main() {
  const [file, email] = process.argv.slice(2);
  if (!file || !email) {
    throw new Error('Usage: ts-node scripts/import-research.ts <file.json> <account-email>');
  }
  const data: ResearchFile = JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'));
  const researchedAt = new Date(data.researchedAt);

  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    include: { memberships: true },
  });
  if (!user || user.memberships.length === 0) throw new Error(`No account with organization for ${email}`);
  const organizationId = user.memberships[0].organizationId;

  // One search per research file, found again by its title on re-runs.
  const existingJob = await prisma.scrapeJob.findFirst({
    where: { organizationId, sourceConfig: { path: ['importedFrom'], equals: data.title } },
  });
  const job =
    existingJob ??
    (await prisma.scrapeJob.create({
      data: {
        organizationId,
        userId: user.id,
        keywords: data.job.keywords,
        location: data.job.location,
        source: data.job.source,
        country: data.job.country,
        sourceConfig: { importedFrom: data.title },
        status: 'completed',
        progress: 100,
        estimatedLeads: data.leads.length,
        startedAt: researchedAt,
        completedAt: researchedAt,
        createdAt: researchedAt,
      },
    }));

  let created = 0;
  let updated = 0;

  for (const row of data.leads) {
    const dedupeHash = crypto
      .createHash('sha256')
      .update(`research|${row.registrationNumber || row.name.toLowerCase()}`)
      .digest('hex');

    const research: ResearchDetails = {
      note: row.note,
      evidence: row.evidence,
      sources: row.sources,
      companyStatus: row.companyStatus,
      companyNotes: row.companyNotes,
      reviews: row.reviews,
      hours: row.hours,
      skipReason: row.skipReason,
    };

    const socialLinks: Record<string, string> = {};
    if (row.instagram) socialLinks.instagram = row.instagram;
    if (row.facebook) socialLinks.facebook = row.facebook;
    if (row.tiktok) socialLinks.tiktok = row.tiktok;

    const fields = {
      jobId: job.id,
      name: row.name,
      category: row.category ?? null,
      // Public trading address, else just the area. Never a home address.
      address: row.tradingAddress ?? row.area ?? null,
      phone: row.phone ?? null,
      email: row.email ?? null,
      emailSource: row.email ? 'research' : null,
      website: row.website ?? null,
      source: data.job.source,
      country: data.job.country,
      entityType: 'company',
      contactRestriction: contactRestrictionFor(data.job.country, 'company'),
      registrationNumber: row.registrationNumber ?? null,
      incorporatedOn: row.incorporatedOn ? new Date(row.incorporatedOn) : null,
      tradingName: row.tradingName ?? null,
      tradingAddress: row.tradingAddress ?? null,
      registeredAddressType: row.registeredAddressType ?? 'unknown',
      tradingStatus: row.tradingStatus,
      websiteNeed: row.websiteNeed,
      matchConfidence: row.matchConfidence ?? 'none',
      priority: row.priority,
      bookingUrl: row.bookingUrl ?? null,
      bookingPlatform: row.bookingPlatform ?? bookingPlatformOf(row.bookingUrl) ?? null,
      pitchAngle: row.pitchAngle ?? null,
      research: research as unknown as Prisma.InputJsonValue,
      researchedAt,
      enrichmentStatus: 'enriched',
      enrichedAt: researchedAt,
    };

    const existing = await prisma.lead.findUnique({
      where: { organizationId_dedupeHash: { organizationId, dedupeHash } },
      select: { id: true },
    });

    if (existing) {
      await prisma.lead.update({ where: { id: existing.id }, data: fields });
      await prisma.leadEnrichment.deleteMany({ where: { leadId: existing.id, source: 'manual_research' } });
      if (Object.keys(socialLinks).length) {
        await prisma.leadEnrichment.create({
          data: { leadId: existing.id, extractedEmails: [], extractedPhones: [], socialLinks, source: 'manual_research' },
        });
      }
      updated++;
    } else {
      await prisma.lead.create({
        data: {
          ...fields,
          organizationId,
          dedupeHash,
          createdAt: researchedAt,
          enrichments: Object.keys(socialLinks).length
            ? { create: { extractedEmails: [], extractedPhones: [], socialLinks, source: 'manual_research' } }
            : undefined,
        },
      });
      created++;
    }
  }

  const total = await prisma.lead.count({ where: { jobId: job.id } });
  await prisma.scrapeJob.update({
    where: { id: job.id },
    data: { leadsFound: total, leadsEnriched: total },
  });

  const byPriority = data.leads.reduce<Record<string, number>>((acc, r) => {
    acc[r.priority] = (acc[r.priority] ?? 0) + 1;
    return acc;
  }, {});
  console.log(`Search ${job.id}: ${created} created, ${updated} updated`, byPriority);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
