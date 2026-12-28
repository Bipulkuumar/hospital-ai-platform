import { ApiProperty } from '@nestjs/swagger';

import { AllocationStatus } from '../../generated/prisma/enums.js';

export class BedAllocationResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '77777777-7777-4777-8777-777777777777',
  })
  id: string;

  @ApiProperty({
    format: 'uuid',
    example: '33333333-3333-4333-8333-333333333333',
  })
  admissionId: string;

  @ApiProperty({
    format: 'uuid',
    example: '55555555-5555-4555-8555-555555555555',
  })
  bedId: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-28T01:00:00.000Z',
  })
  allocatedAt: Date;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: null,
  })
  releasedAt: Date | null;

  @ApiProperty({ enum: AllocationStatus, example: AllocationStatus.ACTIVE })
  status: AllocationStatus;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-28T01:00:00.000Z',
  })
  createdAt: Date;
}
