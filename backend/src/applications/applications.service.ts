import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateApplicationDto } from './dto/create-application.dto';
import { UpdateApplicationStatusDto } from './dto/update-application-status.dto';
import { normalizeSkills } from '../utils/skills.util';

@Injectable()
export class ApplicationsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateApplicationDto, candidateId: string, resumeFilePath?: string) {
    const job = await this.prisma.job.findUnique({ where: { id: dto.jobId } });
    if (!job) throw new NotFoundException('Job not found');
    if (job.status === 'CLOSED') throw new BadRequestException('This job position has been closed and is no longer accepting applications.');

    const existing = await this.prisma.application.findUnique({
      where: { jobId_candidateId: { jobId: dto.jobId, candidateId } },
    });
    if (existing) throw new ConflictException('You have already applied to this job');

    return this.prisma.application.create({
      data: {
        jobId: dto.jobId,
        candidateId,
        fullName: dto.fullName,
        phone: dto.phone,
        yearsOfExperience: dto.yearsOfExperience,
        location: dto.location,
        currentCtc: dto.currentCtc,
        expectedCtc: dto.expectedCtc,
        noticePeriod: dto.noticePeriod,
        resumeUrl: dto.resumeUrl ?? null,
        resumeFilePath: resumeFilePath ?? null,
        skills: normalizeSkills(dto.skills),
        openToRelocate: dto.openToRelocate ?? false,
      },
      include: { job: { select: { title: true, department: true } } },
    });
  }

  findAll() {
    return this.prisma.application.findMany({
      include: {
        job: { select: { title: true, department: true } },
        candidate: { select: { email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  findByCandidate(candidateId: string) {
    return this.prisma.application.findMany({
      where: { candidateId },
      include: { job: { select: { title: true, department: true, status: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateStatus(id: string, dto: UpdateApplicationStatusDto) {
    const application = await this.prisma.application.findUnique({ where: { id } });
    if (!application) throw new NotFoundException('Application not found');
    return this.prisma.application.update({ where: { id }, data: { status: dto.status } });
  }

  async toggleBookmark(id: string) {
    const application = await this.prisma.application.findUnique({ where: { id } });
    if (!application) throw new NotFoundException('Application not found');
    return this.prisma.application.update({
      where: { id },
      data: { isBookmarked: !application.isBookmarked },
    });
  }
}
