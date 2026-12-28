import { ApiProperty } from '@nestjs/swagger';

export class WardResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '33333333-3333-4333-8333-333333333333',
  })
  id: string;

  @ApiProperty({ example: 'ICU-A' })
  name: string;

  @ApiProperty({
    format: 'uuid',
    example: '11111111-1111-4111-8111-111111111111',
  })
  departmentId: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-28T00:00:00.000Z',
  })
  createdAt: Date;
}
