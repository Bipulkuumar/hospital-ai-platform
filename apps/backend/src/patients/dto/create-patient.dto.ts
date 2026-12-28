import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

import { Gender } from '../../generated/prisma/enums.js';

export class CreatePatientDto {
  @ApiProperty({
    description: 'Unique hospital patient identifier',
    example: 'PAT-1001',
    minLength: 2,
    maxLength: 50,
  })
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  patientNumber: string;

  @ApiProperty({
    description: 'Patient first name',
    example: 'Aarav',
    minLength: 2,
    maxLength: 100,
  })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  firstName: string;

  @ApiPropertyOptional({
    description: 'Patient last name',
    example: 'Sharma',
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  lastName?: string;

  @ApiPropertyOptional({
    description: 'Date of birth in ISO 8601 format',
    format: 'date-time',
    example: '1990-05-14T00:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @ApiPropertyOptional({
    description: 'Patient gender (defaults to NOT_SPECIFIED)',
    enum: Gender,
    default: Gender.NOT_SPECIFIED,
    example: Gender.MALE,
  })
  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender;

  @ApiPropertyOptional({
    description: '10-digit patient contact phone number',
    pattern: '^[0-9]{10}$',
    example: '9876543210',
  })
  @IsOptional()
  @Matches(/^[0-9]{10}$/)
  phone?: string;
}
