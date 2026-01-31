-- AlterTable
ALTER TABLE "leads" ADD COLUMN     "source" TEXT NOT NULL DEFAULT 'google_places',
ADD COLUMN     "sourceId" TEXT,
ADD COLUMN     "sourceUrl" TEXT;

-- AlterTable
ALTER TABLE "scrape_jobs" ADD COLUMN     "source" TEXT NOT NULL DEFAULT 'google_places',
ADD COLUMN     "sourceConfig" JSONB NOT NULL DEFAULT '{}';

-- CreateIndex
CREATE INDEX "leads_source_idx" ON "leads"("source");
