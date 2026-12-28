
import {
    IsDateString,
    IsEnum,
    IsOptional,
    IsString,
    Matches,
    MaxLength,
    MinLength,
} from 'class-validator';

import { Gender } from '../../generated/prisma/enums.js';

export class CreatePatientDto {
    @IsString()
    @MinLength(2)
    @MaxLength(50)
    patientNumber: string;

    @IsString()
    @MinLength(2)
    @MaxLength(100)
    firstName: string;

    @IsOptional()
    @IsString()
    @MaxLength(100)
    lastName?: string;

    @IsOptional()
    @IsDateString()
    dateOfBirth?: string;

    @IsOptional()
    @IsEnum(Gender)
    gender?: Gender;

    @IsOptional()
    @Matches(/^[0-9]{10}$/)
    phone?: string;
}
