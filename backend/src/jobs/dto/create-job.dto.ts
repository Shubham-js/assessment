import { IsArray, IsEnum, IsNumber, IsOptional, IsString, Min, MinLength } from 'class-validator';
import { Department, JobStatus, WorkplaceType } from '@prisma/client';

export class CreateJobDto {
  @IsString()
  @MinLength(3)
  title: string;

  @IsString()
  @MinLength(10)
  description: string;

  @IsEnum(Department)
  department: Department;

  @IsNumber()
  @Min(0)
  @IsOptional()
  minExperienceRequired?: number;

  @IsEnum(JobStatus)
  @IsOptional()
  status?: JobStatus;

  @IsEnum(WorkplaceType)
  @IsOptional()
  workplaceType?: WorkplaceType;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  locations?: string[];
}
