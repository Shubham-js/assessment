-- CreateEnum (idempotent — db push may have already created it)
DO $$ BEGIN
  CREATE TYPE "WorkplaceType" AS ENUM ('REMOTE', 'HYBRID', 'OFFICE');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AlterTable: Job
ALTER TABLE "Job" ADD COLUMN IF NOT EXISTS "workplaceType" "WorkplaceType" NOT NULL DEFAULT 'OFFICE';
ALTER TABLE "Job" ADD COLUMN IF NOT EXISTS "locations" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

-- AlterTable: CandidateProfile
ALTER TABLE "CandidateProfile" ADD COLUMN IF NOT EXISTS "preferredLocation" TEXT;
ALTER TABLE "CandidateProfile" ADD COLUMN IF NOT EXISTS "openToWorkLocations" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

-- AlterTable: Application
ALTER TABLE "Application" ADD COLUMN IF NOT EXISTS "openToRelocate" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable: JobAuditLog
CREATE TABLE IF NOT EXISTS "JobAuditLog" (
  "id"           TEXT NOT NULL,
  "jobId"        TEXT NOT NULL,
  "editedById"   TEXT NOT NULL,
  "editedFields" JSONB NOT NULL,
  "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "JobAuditLog_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey (idempotent)
DO $$ BEGIN
  ALTER TABLE "JobAuditLog" ADD CONSTRAINT "JobAuditLog_jobId_fkey"
    FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "JobAuditLog" ADD CONSTRAINT "JobAuditLog_editedById_fkey"
    FOREIGN KEY ("editedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
