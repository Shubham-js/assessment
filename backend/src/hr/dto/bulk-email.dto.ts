import { IsString, MinLength } from 'class-validator';

export class BulkEmailDto {
  @IsString()
  status: string; // 'ALL' | ApplicationStatus

  @IsString()
  @MinLength(1)
  subject: string;

  @IsString()
  @MinLength(1)
  body: string;
}
