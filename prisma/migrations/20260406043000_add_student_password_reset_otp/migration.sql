-- CreateTable
CREATE TABLE "StudentPasswordResetOtp" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "otpHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "blockedUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "studentUserId" TEXT,

    CONSTRAINT "StudentPasswordResetOtp_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StudentPasswordResetOtp_email_createdAt_idx" ON "StudentPasswordResetOtp"("email", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "StudentPasswordResetOtp_expiresAt_idx" ON "StudentPasswordResetOtp"("expiresAt");

-- AddForeignKey
ALTER TABLE "StudentPasswordResetOtp" ADD CONSTRAINT "StudentPasswordResetOtp_studentUserId_fkey" FOREIGN KEY ("studentUserId") REFERENCES "StudentUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;
