import {
  Controller,
  Get,
  Put,
  Post,
  Delete,
  Body,
  Param,
  HttpCode,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { CandidateService } from './candidate.service';
import { UpsertProfileDto } from './dto/upsert-profile.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('candidate')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.CANDIDATE)
export class CandidateController {
  constructor(private candidateService: CandidateService) {}

  @Get('profile')
  getProfile(@CurrentUser() user: { id: string }) {
    return this.candidateService.getProfile(user.id);
  }

  @Put('profile')
  upsertProfile(
    @Body() dto: UpsertProfileDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.candidateService.upsertProfile(user.id, dto);
  }

  @Get('saved-jobs')
  getSavedJobs(@CurrentUser() user: { id: string }) {
    return this.candidateService.getSavedJobs(user.id);
  }

  @Post('saved-jobs')
  saveJob(
    @CurrentUser() user: { id: string },
    @Body('jobId') jobId: string,
  ) {
    return this.candidateService.saveJob(user.id, jobId);
  }

  @Delete('saved-jobs/:jobId')
  @HttpCode(204)
  async unsaveJob(
    @CurrentUser() user: { id: string },
    @Param('jobId') jobId: string,
  ) {
    await this.candidateService.unsaveJob(user.id, jobId);
  }
}
