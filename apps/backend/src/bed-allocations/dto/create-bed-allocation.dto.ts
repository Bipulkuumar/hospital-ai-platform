import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class CreateBedAllocationDto {
  @ApiProperty({
    description: 'UUID of the eligible admission (CONFIRMED or ADMITTED)',
    format: 'uuid',
    example: '33333333-3333-4333-8333-333333333333',
  })
  @IsUUID()
  admissionId: string;

  @ApiProperty({
    description:
      'UUID of the AVAILABLE bed in the same department as the admission',
    format: 'uuid',
    example: '55555555-5555-4555-8555-555555555555',
  })
  @IsUUID()
  bedId: string;
}
