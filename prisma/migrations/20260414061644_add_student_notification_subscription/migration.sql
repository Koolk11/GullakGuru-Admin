-- CreateTable
CREATE TABLE "StudentNotificationSubscription" (
    "id" TEXT NOT NULL,
    "studentUserId" TEXT NOT NULL,
    "fcmToken" TEXT NOT NULL,
    "deviceId" TEXT,
    "userAgent" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudentNotificationSubscription_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StudentNotificationSubscription_studentUserId_isActive_upda_idx" ON "StudentNotificationSubscription"("studentUserId", "isActive", "updatedAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "StudentNotificationSubscription_studentUserId_fcmToken_key" ON "StudentNotificationSubscription"("studentUserId", "fcmToken");

-- AddForeignKey
ALTER TABLE "StudentNotificationSubscription" ADD CONSTRAINT "StudentNotificationSubscription_studentUserId_fkey" FOREIGN KEY ("studentUserId") REFERENCES "StudentUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;
