-- CreateTable
CREATE TABLE "TopicLesson" (
    "id" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "mediaType" TEXT NOT NULL,
    "mediaUrl" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TopicLesson_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TopicLesson_topicId_order_idx" ON "TopicLesson"("topicId", "order");

-- CreateIndex
CREATE INDEX "TopicLesson_topicId_updatedAt_idx" ON "TopicLesson"("topicId", "updatedAt" DESC);

-- AddForeignKey
ALTER TABLE "TopicLesson" ADD CONSTRAINT "TopicLesson_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "Topic"("id") ON DELETE CASCADE ON UPDATE CASCADE;
