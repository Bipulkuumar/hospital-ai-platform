import { ApiProperty } from '@nestjs/swagger';

import { BedStatus } from '../../generated/prisma/enums.js';

export class BedResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '44444444-4444-4444-8444-444444444444',
  })
  id: string;

  @ApiProperty({ example: 'ICU-101' })
  bedNumber: string;

  @ApiProperty({ example: 'ICU' })
  bedType: string;

  @ApiProperty({ enum: BedStatus, example: BedStatus.AVAILABLE })
  status: BedStatus;

  @ApiProperty({
    format: 'uuid',
    example: '33333333-3333-4333-8333-333333333333',
  })
  wardId: string;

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
