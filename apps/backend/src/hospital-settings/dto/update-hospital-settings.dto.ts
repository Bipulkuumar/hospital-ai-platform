import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  Validate,
  ValidateIf,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

@ValidatorConstraint({ name: 'isIanaTimeZone', async: false })
export class IsIanaTimeZoneConstraint
  implements ValidatorConstraintInterface
{
  validate(value: unknown): boolean {
    if (typeof value !== 'string' || value.trim().length === 0) {
      return false;
    }

    try {
      Intl.DateTimeFormat(undefined, { timeZone: value });
      return true;
    } catch {
      return false;
    }
  }

  defaultMessage(): string {
    return 'timeZone must be a valid IANA time zone (e.g., "UTC", "Asia/Kolkata")';
  }
}

export class UpdateHospitalSettingsDto {
  @ApiPropertyOptional({
    description: 'Hospital display name',
    example: 'City General Hospital',
    minLength: 2,
    maxLength: 150,
  })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  hospitalName?: string;

  @ApiPropertyOptional({
    description: 'Hospital street address (nullable)',
    type: String,
    nullable: true,
    example: '123 Health Ave, Bengaluru',
    minLength: 1,
    maxLength: 300,
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(300)
  address?: string | null;

  @ApiPropertyOptional({
    description: 'Hospital contact phone number (nullable)',
    type: String,
    nullable: true,
    pattern: '^[0-9+\\-\\s()]{7,20}$',
    example: '+91-80-26543210',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Matches(/^[0-9+\-\s()]{7,20}$/, {
    message:
      'contactNumber must be 7-20 characters and contain only digits, spaces, +, -, or parentheses',
  })
  contactNumber?: string | null;

  @ApiPropertyOptional({
    description: 'Hospital administrative email address (nullable)',
    type: String,
    format: 'email',
    nullable: true,
    example: 'admin@hospital-ai.org',
    maxLength: 150,
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsEmail()
  @MaxLength(150)
  email?: string | null;

  @ApiPropertyOptional({
    description: 'Valid IANA time zone identifier',
    example: 'Asia/Kolkata',
    minLength: 1,
    maxLength: 100,
  })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  @Validate(IsIanaTimeZoneConstraint)
  timeZone?: string;
}
