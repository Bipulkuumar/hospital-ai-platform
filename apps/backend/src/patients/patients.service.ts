
import {
    ConflictException,
    Injectable,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { CreatePatientDto } from './dto/create-patient.dto.js';

@Injectable()
export class PatientsService {
    constructor(
        private readonly prisma: PrismaService,
    ) { }

    async create(dto: CreatePatientDto) {
        try {
            return await this.prisma.patient.create({
                data: {
                    patientNumber: dto.patientNumber,
                    firstName: dto.firstName,
                    lastName: dto.lastName,
                    dateOfBirth: dto.dateOfBirth
                        ? new Date(dto.dateOfBirth)
                        : undefined,
                    gender: dto.gender,
                    phone: dto.phone,
                },
            });
        } catch (error) {
            if (
                typeof error === 'object' &&
                error !== null &&
                'code' in error &&
                error.code === 'P2002'
            ) {
                throw new ConflictException(
                    'Patient number already exists',
                );
            }

            throw error;
        }
    }
}
