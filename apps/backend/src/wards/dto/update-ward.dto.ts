import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class UpdateWardDto {
  @ApiPropertyOptional({
    description: 'Updated ward name (unique within its department)',
    example: 'ICU-B',
    minLength: 2,
    maxLength: 100,
  })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional({
    description: 'Updated department UUID for the ward',
    format: 'uuid',
    example: '22222222-2222-4222-8222-222222222222',
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsUUID()
  departmentId?: string;
}
