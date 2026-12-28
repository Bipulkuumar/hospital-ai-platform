import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

import { Gender } from '../../generated/prisma/enums.js';

export class UpdatePatientDto {
  @ApiPropertyOptional({
    description: 'Updated unique hospital patient identifier',
    example: 'PAT-1002',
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
  patientNumber?: string;

  @ApiPropertyOptional({
    description: 'Updated patient first name',
    example: 'Aarav',
    minLength: 2,
    maxLength: 100,
  })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  firstName?: string;

  @ApiPropertyOptional({
    description: 'Updated patient last name (nullable)',
    type: String,
    nullable: true,
    example: 'Sharma',
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  lastName?: string | null;

  @ApiPropertyOptional({
    description: 'Updated date of birth in ISO 8601 format (nullable)',
    type: String,
    format: 'date-time',
    nullable: true,
    example: '1990-05-14T00:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  dateOfBirth?: string | null;

  @ApiPropertyOptional({
    description: 'Updated patient gender',
    enum: Gender,
    example: Gender.FEMALE,
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(Gender)
  gender?: Gender;

  @ApiPropertyOptional({
    description: 'Updated 10-digit patient contact phone number (nullable)',
    type: String,
    nullable: true,
    pattern: '^[0-9]{10}$',
    example: '9876543210',
  })
  @IsOptional()
  @Matches(/^[0-9]{10}$/)
  phone?: string | null;
}
