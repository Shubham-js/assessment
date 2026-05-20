-- AlterTable
ALTER TABLE "Application" ADD COLUMN     "phone" TEXT;

-- AlterTable
ALTER TABLE "Job" ADD COLUMN     "minExperienceRequired" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "organization" TEXT;

-- CreateTable
CREATE TABLE "CandidateProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "yearsOfExperience" DOUBLE PRECISION NOT NULL,
    "location" TEXT NOT NULL,
    "currentCtc" TEXT NOT NULL,
    "expectedCtc" TEXT NOT NULL,
    "noticePeriod" TEXT NOT NULL,
    "resumeUrl" TEXT,
    "resumeFilePath" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CandidateProfile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CandidateProfile_userId_key" ON "CandidateProfile"("userId");

-- AddForeignKey
ALTER TABLE "CandidateProfile" ADD CONSTRAINT "CandidateProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
