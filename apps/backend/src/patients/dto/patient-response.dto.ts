import { ApiProperty } from '@nestjs/swagger';

import { Gender } from '../../generated/prisma/enums.js';

export class PatientResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '11111111-1111-4111-8111-111111111111',
  })
  id: string;

  @ApiProperty({ example: 'PAT-1001' })
  patientNumber: string;

  @ApiProperty({ example: 'Aarav' })
  firstName: string;

  @ApiProperty({ type: String, nullable: true, example: 'Sharma' })
  lastName: string | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: '1990-05-14T00:00:00.000Z',
  })
  dateOfBirth: Date | null;

  @ApiProperty({ enum: Gender, example: Gender.MALE })
  gender: Gender;

  @ApiProperty({ type: String, nullable: true, example: '9876543210' })
  phone: string | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-28T00:00:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-28T00:00:00.000Z',
  })
  updatedAt: Date;
}
