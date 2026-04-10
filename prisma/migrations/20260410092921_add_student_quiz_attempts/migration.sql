-- CreateEnum
CREATE TYPE "StudentQuizAttemptStatus" AS ENUM ('COMPLETED');

-- CreateTable
CREATE TABLE "StudentQuizAttempt" (
    "id" TEXT NOT NULL,
    "studentUserId" TEXT NOT NULL,
    "quizId" TEXT NOT NULL,
    "status" "StudentQuizAttemptStatus" NOT NULL DEFAULT 'COMPLETED',
    "score" INTEGER NOT NULL,
    "totalQuestions" INTEGER NOT NULL,
    "correctAnswers" INTEGER NOT NULL,
    "incorrectAnswers" INTEGER NOT NULL,
    "answeredQuestions" INTEGER NOT NULL,
    "scorePercent" INTEGER NOT NULL,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudentQuizAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentQuizAttemptAnswer" (
    "id" TEXT NOT NULL,
    "attemptId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "questionText" TEXT NOT NULL,
    "selectedOptionId" TEXT,
    "correctOptionId" TEXT NOT NULL,
    "isCorrect" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudentQuizAttemptAnswer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StudentQuizAttempt_studentUserId_submittedAt_idx" ON "StudentQuizAttempt"("studentUserId", "submittedAt" DESC);

-- CreateIndex
CREATE INDEX "StudentQuizAttempt_quizId_submittedAt_idx" ON "StudentQuizAttempt"("quizId", "submittedAt" DESC);

-- CreateIndex
CREATE INDEX "StudentQuizAttemptAnswer_attemptId_idx" ON "StudentQuizAttemptAnswer"("attemptId");

-- CreateIndex
CREATE INDEX "StudentQuizAttemptAnswer_questionId_idx" ON "StudentQuizAttemptAnswer"("questionId");

-- AddForeignKey
ALTER TABLE "StudentQuizAttempt" ADD CONSTRAINT "StudentQuizAttempt_studentUserId_fkey" FOREIGN KEY ("studentUserId") REFERENCES "StudentUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentQuizAttempt" ADD CONSTRAINT "StudentQuizAttempt_quizId_fkey" FOREIGN KEY ("quizId") REFERENCES "Quiz"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentQuizAttemptAnswer" ADD CONSTRAINT "StudentQuizAttemptAnswer_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "StudentQuizAttempt"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentQuizAttemptAnswer" ADD CONSTRAINT "StudentQuizAttemptAnswer_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "QuizQuestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;
