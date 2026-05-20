import { IsArray, IsNumber, IsOptional, IsString, IsUrl, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class UpsertProfileDto {
  @IsString()
  fullName: string;

  @IsString()
  phone: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  yearsOfExperience: number;

  @IsString()
  location: string;

  @IsString()
  currentCtc: string;

  @IsString()
  expectedCtc: string;

  @IsString()
  noticePeriod: string;

  @IsOptional()
  @IsUrl({}, { message: 'resumeUrl must be a valid URL' })
  resumeUrl?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  skills?: string[];

  @IsOptional()
  @IsString()
  preferredLocation?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  openToWorkLocations?: string[];
}
