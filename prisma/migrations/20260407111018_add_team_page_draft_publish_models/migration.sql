-- CreateTable
CREATE TABLE "TeamMemberPublished" (
    "id" TEXT NOT NULL,
    "sourceMemberId" TEXT,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "photoUrl" TEXT NOT NULL,
    "bio" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeamMemberPublished_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeamPageContent" (
    "id" TEXT NOT NULL,
    "draftHeroTitle" TEXT NOT NULL,
    "draftHeroDescription" TEXT NOT NULL,
    "publishedHeroTitle" TEXT NOT NULL,
    "publishedHeroDescription" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeamPageContent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TeamMemberPublished_order_createdAt_idx" ON "TeamMemberPublished"("order", "createdAt" DESC);
