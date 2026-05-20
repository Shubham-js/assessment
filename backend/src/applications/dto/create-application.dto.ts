import { IsArray, IsBoolean, IsNotEmpty, IsNumber, IsOptional, IsString, IsUrl, Min } from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateApplicationDto {
  @IsString()
  @IsNotEmpty()
  jobId: string;

  @IsString()
  @IsNotEmpty({ message: 'Full name is required' })
  fullName: string;

  @IsString()
  @IsNotEmpty({ message: 'Phone number is required' })
  phone: string;

  @Transform(({ value }) => parseFloat(value))
  @IsNumber()
  @Min(0)
  yearsOfExperience: number;

  @IsString()
  @IsNotEmpty({ message: 'Location is required' })
  location: string;

  @IsString()
  @IsNotEmpty({ message: 'Current CTC is required' })
  currentCtc: string;

  @IsString()
  @IsNotEmpty({ message: 'Expected CTC is required' })
  expectedCtc: string;

  @IsString()
  @IsNotEmpty({ message: 'Notice period is required' })
  noticePeriod: string;

  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsUrl({}, { message: 'resumeUrl must be a valid URL' })
  resumeUrl?: string;

  // FormData sends skills as a JSON string
  @IsOptional()
  @Transform(({ value }) => {
    if (!value) return [];
    if (Array.isArray(value)) return value;
    try { return JSON.parse(value); } catch { return []; }
  })
  @IsArray()
  @IsString({ each: true })
  skills?: string[];

  // FormData sends boolean as string 'true'/'false'
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  openToRelocate?: boolean;
}
