import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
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

export class CreateBedDto {
  @ApiProperty({
    description: 'Unique hospital bed number',
    example: 'ICU-101',
    minLength: 1,
    maxLength: 50,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  bedNumber: string;

  @ApiProperty({
    description: 'Bed category/type',
    example: 'ICU',
    minLength: 2,
    maxLength: 50,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  bedType: string;

  @ApiProperty({
    description: 'UUID of the ward this bed belongs to',
    format: 'uuid',
    example: '33333333-3333-4333-8333-333333333333',
  })
  @IsUUID()
  wardId: string;

  @ApiPropertyOptional({
    description: 'Initial bed status (defaults to AVAILABLE)',
    enum: BedStatus,
    default: BedStatus.AVAILABLE,
    example: BedStatus.AVAILABLE,
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(BedStatus)
  status?: BedStatus;
}
