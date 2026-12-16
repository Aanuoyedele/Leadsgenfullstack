-- AlterTable
ALTER TABLE "leads" ADD COLUMN     "scoreReasons" JSONB,
ADD COLUMN     "emailStatus" TEXT,
ADD COLUMN     "emailType" TEXT,
ADD COLUMN     "websiteSignals" JSONB;
