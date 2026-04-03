-- CreateEnum
CREATE TYPE "StudentLifecycleStatus" AS ENUM ('ACTIVE', 'SUSPENDED');

-- AlterTable
ALTER TABLE "StudentUser" ADD COLUMN     "lifecycleStatus" "StudentLifecycleStatus" NOT NULL DEFAULT 'ACTIVE';
