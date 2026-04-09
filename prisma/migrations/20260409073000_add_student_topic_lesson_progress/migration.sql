-- CreateEnum
CREATE TYPE "StudentLessonProgressStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED');

-- CreateTable
CREATE TABLE "StudentTopicLessonProgress" (
    "id" TEXT NOT NULL,
    "studentUserId" TEXT NOT NULL,
    "lessonId" TEXT NOT NULL,
    "status" "StudentLessonProgressStatus" NOT NULL,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudentTopicLessonProgress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StudentTopicLessonProgress_studentUserId_lessonId_key" ON "StudentTopicLessonProgress"("studentUserId", "lessonId");

-- CreateIndex
CREATE INDEX "StudentTopicLessonProgress_studentUserId_status_idx" ON "StudentTopicLessonProgress"("studentUserId", "status");

-- CreateIndex
CREATE INDEX "StudentTopicLessonProgress_lessonId_idx" ON "StudentTopicLessonProgress"("lessonId");

-- AddForeignKey
ALTER TABLE "StudentTopicLessonProgress" ADD CONSTRAINT "StudentTopicLessonProgress_studentUserId_fkey" FOREIGN KEY ("studentUserId") REFERENCES "StudentUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentTopicLessonProgress" ADD CONSTRAINT "StudentTopicLessonProgress_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "TopicLesson"("id") ON DELETE CASCADE ON UPDATE CASCADE;
