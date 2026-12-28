import { ApiProperty } from '@nestjs/swagger';

import {
  AdmissionStatus,
  AdmissionType,
} from '../../generated/prisma/enums.js';

export class AdmissionResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '55555555-5555-4555-8555-555555555555',
  })
  id: string;

  @ApiProperty({
    format: 'uuid',
    example: '11111111-1111-4111-8111-111111111111',
  })
  patientId: string;

  @ApiProperty({
    format: 'uuid',
    example: '22222222-2222-4222-8222-222222222222',
  })
  departmentId: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-28T10:00:00.000Z',
  })
  admissionDate: Date;

  @ApiProperty({ enum: AdmissionType, example: AdmissionType.EMERGENCY })
  admissionType: AdmissionType;

  @ApiProperty({ enum: AdmissionStatus, example: AdmissionStatus.REQUESTED })
  status: AdmissionStatus;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: null,
  })
  dischargeDate: Date | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-28T10:00:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-28T10:00:00.000Z',
  })
  updatedAt: Date;
}
