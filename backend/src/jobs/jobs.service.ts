import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { JobStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateJobDto } from './dto/create-job.dto';
import { UpdateJobDto } from './dto/update-job.dto';

const JOB_INCLUDE = {
  postedBy: { select: { email: true } },
  _count: { select: { applications: true } },
};

@Injectable()
export class JobsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateJobDto, userId: string) {
    const hrUser = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!hrUser?.organization) {
      throw new BadRequestException('Your account does not have an organization. Please contact support.');
    }
    return this.prisma.job.create({
      data: {
        title: dto.title,
        description: dto.description,
        department: dto.department,
        organization: hrUser.organization,
        minExperienceRequired: dto.minExperienceRequired ?? 0,
        status: dto.status ?? JobStatus.OPEN,
        workplaceType: dto.workplaceType ?? 'OFFICE',
        locations: dto.locations ?? [],
        postedById: userId,
      },
      include: JOB_INCLUDE,
    });
  }

  async update(id: string, dto: UpdateJobDto, editorId: string) {
    const job = await this.prisma.job.findUnique({ where: { id } });
    if (!job) throw new NotFoundException('Job not found');

    const editor = await this.prisma.user.findUnique({ where: { id: editorId } });
    if (!editor?.organization || editor.organization !== job.organization) {
      throw new ForbiddenException('You can only edit jobs from your own organization');
    }

    // Build structured diff for audit log
    const editedFields: Record<string, { from: unknown; to: unknown }> = {};
    for (const [key, value] of Object.entries(dto)) {
      if (value === undefined) continue;
      const current = (job as Record<string, unknown>)[key];
      if (JSON.stringify(current) !== JSON.stringify(value)) {
        editedFields[key] = { from: current, to: value };
      }
    }

    const [updatedJob] = await this.prisma.$transaction([
      this.prisma.job.update({
        where: { id },
        data: dto,
        include: JOB_INCLUDE,
      }),
      this.prisma.jobAuditLog.create({
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        data: { jobId: id, editedById: editorId, editedFields: editedFields as any },
      }),
    ]);

    return updatedJob;
  }

  async findAll(status?: JobStatus, requester?: { role: string } | null) {
    const jobs = await this.prisma.job.findMany({
      where: status ? { status } : undefined,
      include: JOB_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    return jobs.map((j) => this.maskJob(j, requester));
  }

  async findOne(id: string, requester?: { role: string } | null) {
    const job = await this.prisma.job.findUnique({ where: { id }, include: JOB_INCLUDE });
    if (!job) throw new NotFoundException('Job not found');
    return this.maskJob(job, requester);
  }

  getAuditLog(jobId: string) {
    return this.prisma.jobAuditLog.findMany({
      where: { jobId },
      include: { editedBy: { select: { email: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  private maskJob(job: any, requester?: { role: string } | null) {
    if (requester?.role === 'CANDIDATE' && job.postedBy?.email) {
      return {
        ...job,
        postedBy: { ...job.postedBy, email: job.postedBy.email.split('@')[0] },
      };
    }
    return job;
  }
}
