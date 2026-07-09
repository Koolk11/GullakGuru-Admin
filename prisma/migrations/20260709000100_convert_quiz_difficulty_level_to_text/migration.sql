ALTER TABLE "Quiz"
ALTER COLUMN "difficulty" TYPE TEXT USING "difficulty"::text;

ALTER TABLE "Quiz"
ALTER COLUMN "level" TYPE TEXT USING "level"::text;
