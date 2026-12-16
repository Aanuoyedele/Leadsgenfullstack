-- AlterTable
ALTER TABLE "scrape_jobs" ADD COLUMN     "country" TEXT NOT NULL DEFAULT 'NG';

-- AlterTable
ALTER TABLE "leads" ADD COLUMN     "emailSource" TEXT,
ADD COLUMN     "country" TEXT,
ADD COLUMN     "entityType" TEXT,
ADD COLUMN     "registrationNumber" TEXT,
ADD COLUMN     "incorporatedOn" TIMESTAMP(3),
ADD COLUMN     "decisionMakers" JSONB,
ADD COLUMN     "contactRestriction" TEXT;

-- CreateIndex
CREATE INDEX "leads_organizationId_country_idx" ON "leads"("organizationId", "country");
