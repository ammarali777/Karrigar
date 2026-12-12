ALTER TABLE "JobRequest"
ADD COLUMN "requiredSkills" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "additionalRequirements" VARCHAR(1500);
