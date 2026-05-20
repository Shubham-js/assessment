import { Controller, Get, Post, Body, Param, Query, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { HrService } from './hr.service';
import { BulkEmailDto } from './dto/bulk-email.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('hr')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.HR)
export class HrController {
  constructor(private hrService: HrService) {}

  @Get('jobs-with-applications')
  getJobsWithApplications(
    @CurrentUser() user: { organization?: string },
  ) {
    return this.hrService.getJobsWithApplications(user.organization ?? '');
  }

  @Get('search-candidates')
  searchCandidates(
    @Query('query') query: string,
    @Query('skills') skills: string,
    @CurrentUser() user: { organization?: string },
  ) {
    return this.hrService.searchCandidates(query ?? '', user.organization ?? '', skills);
  }

  @Post('jobs/:jobId/bulk-email')
  sendBulkEmail(
    @Param('jobId') jobId: string,
    @Body() dto: BulkEmailDto,
    @CurrentUser() user: { organization?: string },
  ) {
    return this.hrService.sendBulkEmail(jobId, dto, user.organization ?? '');
  }
}
