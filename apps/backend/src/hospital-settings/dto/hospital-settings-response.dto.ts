import { ApiProperty } from '@nestjs/swagger';

export class HospitalSettingsResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '11111111-1111-4111-8111-111111111111',
  })
  id: string;

  @ApiProperty({
    description: 'Singleton guard key (always 1)',
    example: 1,
  })
  singletonKey: number;

  @ApiProperty({ example: 'City General Hospital' })
  hospitalName: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '123 Health Ave, Bengaluru',
  })
  address: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '+91-80-26543210',
  })
  contactNumber: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'admin@hospital-ai.org',
  })
  email: string | null;

  @ApiProperty({ example: 'Asia/Kolkata' })
  timeZone: string;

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
