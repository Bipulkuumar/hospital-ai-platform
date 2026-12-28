import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsUUID, ValidateIf } from 'class-validator';

import { AdmissionType } from '../../generated/prisma/enums.js';

export class CreateAdmissionDto {
  @ApiProperty({
    description: 'UUID of the patient being admitted',
    format: 'uuid',
    example: '11111111-1111-4111-8111-111111111111',
  })
  @IsUUID()
  patientId: string;

  @ApiProperty({
    description: 'UUID of the admitting department',
    format: 'uuid',
    example: '22222222-2222-4222-8222-222222222222',
  })
  @IsUUID()
  departmentId: string;

  @ApiProperty({
    description: 'Type of hospital admission',
    enum: AdmissionType,
    example: AdmissionType.EMERGENCY,
  })
  @IsEnum(AdmissionType)
  admissionType: AdmissionType;

  @ApiPropertyOptional({
    description: 'Admission date/time in ISO 8601 format (defaults to now)',
    format: 'date-time',
    example: '2026-12-28T10:00:00.000Z',
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsDateString()
  admissionDate?: string;
}
