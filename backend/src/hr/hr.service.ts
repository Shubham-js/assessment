import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { BulkEmailDto } from './dto/bulk-email.dto';
import { normalizeSkills } from '../utils/skills.util';

@Injectable()
export class HrService {
  constructor(private prisma: PrismaService) {}

  getJobsWithApplications(organization: string) {
    if (!organization) throw new BadRequestException('HR user has no organization set');
    return this.prisma.job.findMany({
      where: { organization },
      include: {
        applications: {
          include: { candidate: { select: { email: true } } },
          orderBy: { createdAt: 'desc' },
        },
        _count: { select: { applications: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async searchCandidates(query: string, organization: string, skillsRaw?: string) {
    const hasText = !!query?.trim();
    const skillList = skillsRaw
      ? normalizeSkills(skillsRaw.split(',').map((s) => s.trim()))
      : [];
    const hasSkills = skillList.length > 0;

    if (!hasText && !hasSkills) return [];

    // Build the application WHERE clause
    const appWhere: Prisma.ApplicationWhereInput = {
      job: { organization },
    };

    const textFilter: Prisma.ApplicationWhereInput = hasText
      ? {
          OR: [
            { fullName: { contains: query, mode: 'insensitive' } },
            { location: { contains: query, mode: 'insensitive' } },
            { candidate: { email: { contains: query, mode: 'insensitive' } } },
            { phone: { contains: query } },
            {
              candidate: {
                candidateProfile: {
                  OR: [
                    { preferredLocation: { contains: query, mode: 'insensitive' } },
                    { openToWorkLocations: { hasSome: [query.toLowerCase()] } },
                  ],
                },
              },
            },
          ],
        }
      : {};

    const skillsFilter: Prisma.ApplicationWhereInput = hasSkills
      ? {
          OR: [
            { skills: { hasSome: skillList } },
            {
              candidate: {
                candidateProfile: { skills: { hasSome: skillList } },
              },
            },
          ],
        }
      : {};

    if (hasText && hasSkills) {
      appWhere.AND = [textFilter, skillsFilter];
    } else if (hasText) {
      appWhere.OR = (textFilter as any).OR;
    } else {
      appWhere.OR = (skillsFilter as any).OR;
    }

    const applications = await this.prisma.application.findMany({
      where: appWhere,
      include: {
        job: { select: { id: true, title: true, department: true } },
        candidate: {
          select: {
            id: true,
            email: true,
            candidateProfile: { select: { skills: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const candidateMap = new Map<string, any>();
    for (const app of applications) {
      const key = app.candidateId;
      if (!candidateMap.has(key)) {
        const profileSkills = app.candidate.candidateProfile?.skills ?? [];
        candidateMap.set(key, {
          candidateId: app.candidateId,
          email: app.candidate.email,
          fullName: app.fullName,
          phone: app.phone,
          location: app.location,
          yearsOfExperience: app.yearsOfExperience,
          currentCtc: app.currentCtc,
          expectedCtc: app.expectedCtc,
          noticePeriod: app.noticePeriod,
          resumeUrl: app.resumeUrl,
          resumeFilePath: app.resumeFilePath,
          skills: profileSkills.length > 0 ? profileSkills : (app.skills ?? []),
          applications: [],
        });
      }
      candidateMap.get(key).applications.push({
        id: app.id,
        jobId: app.jobId,
        jobTitle: app.job.title,
        department: app.job.department,
        status: app.status,
        isBookmarked: app.isBookmarked,
        createdAt: app.createdAt,
        skills: app.skills ?? [],
      });
    }
    return Array.from(candidateMap.values());
  }

  async sendBulkEmail(jobId: string, dto: BulkEmailDto, organization: string) {
    const job = await this.prisma.job.findUnique({ where: { id: jobId } });
    if (!job || job.organization !== organization) {
      throw new NotFoundException('Job not found');
    }

    const applications = await this.prisma.application.findMany({
      where: dto.status === 'ALL' ? { jobId } : { jobId, status: dto.status as any },
      include: { candidate: { select: { email: true } } },
    });

    applications.forEach((app) => {
      const personalizedBody = dto.body.replace(/\{Candidate Name\}/g, app.fullName);
      console.log('\n─────────────────────────────────────────');
      console.log('[SIMULATED EMAIL]');
      console.log(`  To      : ${app.candidate.email}`);
      console.log(`  Name    : ${app.fullName}`);
      console.log(`  Job     : ${job.title}`);
      console.log(`  Status  : ${app.status}`);
      console.log(`  Subject : ${dto.subject}`);
      console.log(`  Body    : ${personalizedBody}`);
      console.log('─────────────────────────────────────────');
    });

    await this.prisma.emailLog.create({
      data: {
        jobId,
        statusGroup: dto.status,
        subject: dto.subject,
        body: dto.body,
        sentToCount: applications.length,
      },
    });

    const n = applications.length;
    return {
      success: true,
      message: `Simulated emails successfully dispatched to ${n} candidate${n === 1 ? '' : 's'}.`,
      count: n,
    };
  }
}
