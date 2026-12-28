import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export const DEFAULT_PENDING_ADMISSIONS_LIMIT = 50;
export const MAX_PENDING_ADMISSIONS_LIMIT = 100;

export class PendingAdmissionsQueryDto {
  @ApiPropertyOptional({
    description: 'Maximum number of pending admission records to return',
    type: Number,
    minimum: 1,
    maximum: MAX_PENDING_ADMISSIONS_LIMIT,
    default: DEFAULT_PENDING_ADMISSIONS_LIMIT,
    example: 25,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_PENDING_ADMISSIONS_LIMIT)
  limit?: number;

  @ApiPropertyOptional({
    description: 'Number of pending admission records to skip',
    type: Number,
    minimum: 0,
    default: 0,
    example: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number;
}
