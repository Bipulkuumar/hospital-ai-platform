import { ApiProperty } from '@nestjs/swagger';

export class DepartmentResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '11111111-1111-4111-8111-111111111111',
  })
  id: string;

  @ApiProperty({ example: 'Cardiology' })
  name: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'Heart and vascular care',
  })
  description: string | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-28T00:00:00.000Z',
  })
  createdAt: Date;
}
