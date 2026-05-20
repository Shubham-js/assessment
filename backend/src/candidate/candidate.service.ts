import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpsertProfileDto } from './dto/upsert-profile.dto';
import { normalizeSkills } from '../utils/skills.util';

@Injectable()
export class CandidateService {
  constructor(private prisma: PrismaService) {}

  getProfile(userId: string) {
    return this.prisma.candidateProfile.findUnique({ where: { userId } });
  }

  upsertProfile(userId: string, dto: UpsertProfileDto) {
    const { skills, openToWorkLocations, ...rest } = dto;
    const data = {
      ...rest,
      skills: normalizeSkills(skills),
      openToWorkLocations: openToWorkLocations ?? [],
    };
    return this.prisma.candidateProfile.upsert({
      where: { userId },
      update: data,
      create: { userId, ...data },
    });
  }

  async saveJob(userId: string, jobId: string) {
    const job = await this.prisma.job.findUnique({ where: { id: jobId } });
    if (!job) throw new NotFoundException('Job not found');
    return this.prisma.savedJob.upsert({
      where: { userId_jobId: { userId, jobId } },
      update: {},
      create: { userId, jobId },
    });
  }

  async unsaveJob(userId: string, jobId: string) {
    await this.prisma.savedJob.deleteMany({ where: { userId, jobId } });
  }

  getSavedJobs(userId: string) {
    return this.prisma.savedJob
      .findMany({
        where: { userId },
        include: {
          job: {
            include: {
              postedBy: { select: { email: true } },
              _count: { select: { applications: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      })
      .then((rows) => rows.map((r) => r.job));
  }
}
