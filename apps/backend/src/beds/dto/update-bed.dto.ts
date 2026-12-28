import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

import { BedStatus } from '../../generated/prisma/enums.js';

export class UpdateBedDto {
  @ApiPropertyOptional({
    description: 'Updated unique bed number',
    example: 'ICU-102',
    minLength: 1,
    maxLength: 50,
  })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  bedNumber?: string;

  @ApiPropertyOptional({
    description: 'Updated bed type',
    example: 'STEP_DOWN',
    minLength: 2,
    maxLength: 50,
  })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  bedType?: string;

  @ApiPropertyOptional({
    description: 'Updated ward UUID',
    format: 'uuid',
    example: '22222222-2222-4222-8222-222222222222',
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsUUID()
  wardId?: string;

  @ApiPropertyOptional({
    description: 'Updated bed operational status',
    enum: BedStatus,
    example: BedStatus.CLEANING,
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(BedStatus)
  status?: BedStatus;
}
