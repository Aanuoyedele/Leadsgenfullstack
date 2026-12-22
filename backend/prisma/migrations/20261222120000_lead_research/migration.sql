-- AlterTable
ALTER TABLE "leads" ADD COLUMN     "tradingName" TEXT,
ADD COLUMN     "tradingAddress" TEXT,
ADD COLUMN     "registeredAddressType" TEXT,
ADD COLUMN     "tradingStatus" TEXT,
ADD COLUMN     "websiteNeed" TEXT,
ADD COLUMN     "matchConfidence" TEXT,
ADD COLUMN     "priority" TEXT,
ADD COLUMN     "bookingUrl" TEXT,
ADD COLUMN     "bookingPlatform" TEXT,
ADD COLUMN     "pitchAngle" TEXT,
ADD COLUMN     "research" JSONB,
ADD COLUMN     "researchedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "leads_organizationId_priority_idx" ON "leads"("organizationId", "priority");
