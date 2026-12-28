import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsUUID, ValidateIf } from 'class-validator';

import {
  AdmissionStatus,
  AdmissionType,
} from '../../generated/prisma/enums.js';

export class UpdateAdmissionDto {
  @ApiPropertyOptional({
    description: 'Updated department UUID',
    format: 'uuid',
    example: '33333333-3333-4333-8333-333333333333',
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsUUID()
  departmentId?: string;

  @ApiPropertyOptional({
    description: 'Updated admission date/time in ISO 8601 format',
    format: 'date-time',
    example: '2026-12-28T10:00:00.000Z',
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsDateString()
  admissionDate?: string;

  @ApiPropertyOptional({
    description: 'Updated admission type',
    enum: AdmissionType,
    example: AdmissionType.ELECTIVE,
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(AdmissionType)
  admissionType?: AdmissionType;

  @ApiPropertyOptional({
    description:
      'Target admission status (valid transitions: REQUESTED -> CONFIRMED|ADMITTED|CANCELLED, CONFIRMED -> ADMITTED|CANCELLED, ADMITTED -> DISCHARGED)',
    enum: AdmissionStatus,
    example: AdmissionStatus.CONFIRMED,
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(AdmissionStatus)
  status?: AdmissionStatus;

  @ApiPropertyOptional({
    description:
      'Discharge date/time in ISO 8601 format (required when transitioning to DISCHARGED; must be >= admissionDate)',
    format: 'date-time',
    example: '2026-12-30T10:00:00.000Z',
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsDateString()
  dischargeDate?: string;
}
