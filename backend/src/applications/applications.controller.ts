import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Param,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { Role } from '@prisma/client';
import { ApplicationsService } from './applications.service';
import { CreateApplicationDto } from './dto/create-application.dto';
import { UpdateApplicationStatusDto } from './dto/update-application-status.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('applications')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ApplicationsController {
  constructor(private applicationsService: ApplicationsService) {}

  @Post()
  @Roles(Role.CANDIDATE)
  @UseInterceptors(
    FileInterceptor('resume', {
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          const dir = join(process.cwd(), 'uploads');
          if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
          cb(null, dir);
        },
        filename: (_req, file, cb) => {
          const suffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
          cb(null, `${suffix}${extname(file.originalname)}`);
        },
      }),
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        const allowed = ['.pdf', '.doc', '.docx'];
        if (allowed.includes(extname(file.originalname).toLowerCase())) {
          cb(null, true);
        } else {
          cb(new BadRequestException('Only PDF and Word documents are allowed'), false);
        }
      },
    }),
  )
  create(
    @Body() dto: CreateApplicationDto,
    @CurrentUser() user: { id: string },
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file && !dto.resumeUrl) {
      throw new BadRequestException(
        'A resume is mandatory. Please upload a file or provide a resume link.',
      );
    }
    return this.applicationsService.create(dto, user.id, file?.filename);
  }

  @Get('my')
  @Roles(Role.CANDIDATE)
  findMine(@CurrentUser() user: { id: string }) {
    return this.applicationsService.findByCandidate(user.id);
  }

  @Get()
  @Roles(Role.HR)
  findAll() {
    return this.applicationsService.findAll();
  }

  @Patch(':id/bookmark')
  @Roles(Role.HR)
  toggleBookmark(@Param('id') id: string) {
    return this.applicationsService.toggleBookmark(id);
  }

  @Patch(':id/status')
  @Roles(Role.HR)
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateApplicationStatusDto,
  ) {
    return this.applicationsService.updateStatus(id, dto);
  }
}
