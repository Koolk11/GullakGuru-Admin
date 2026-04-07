-- CreateTable
CREATE TABLE "StudentContactReport" (
    "id" TEXT NOT NULL,
    "studentUserId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "priority" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "attachmentUrls" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudentContactReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StudentContactReport_studentUserId_createdAt_idx" ON "StudentContactReport"("studentUserId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "StudentContactReport_createdAt_idx" ON "StudentContactReport"("createdAt" DESC);

-- AddForeignKey
ALTER TABLE "StudentContactReport" ADD CONSTRAINT "StudentContactReport_studentUserId_fkey" FOREIGN KEY ("studentUserId") REFERENCES "StudentUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;
