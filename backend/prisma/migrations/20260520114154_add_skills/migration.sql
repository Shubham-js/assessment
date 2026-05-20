-- AlterTable
ALTER TABLE "Application" ADD COLUMN     "skills" TEXT[];

-- AlterTable
ALTER TABLE "CandidateProfile" ADD COLUMN     "skills" TEXT[];

-- CreateIndex
CREATE INDEX "Application_skills_idx" ON "Application" USING GIN ("skills");

-- CreateIndex
CREATE INDEX "CandidateProfile_skills_idx" ON "CandidateProfile" USING GIN ("skills");
