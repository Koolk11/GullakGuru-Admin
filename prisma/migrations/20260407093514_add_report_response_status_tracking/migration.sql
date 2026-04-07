-- CreateEnum
CREATE TYPE "ContactReportStatus" AS ENUM ('PENDING', 'RESPONDED');

-- AlterTable
ALTER TABLE "StudentContactReport" ADD COLUMN     "respondedAt" TIMESTAMP(3),
ADD COLUMN     "respondedByAdminId" TEXT,
ADD COLUMN     "status" "ContactReportStatus" NOT NULL DEFAULT 'PENDING';

-- CreateIndex
CREATE INDEX "StudentContactReport_status_createdAt_idx" ON "StudentContactReport"("status", "createdAt" DESC);
