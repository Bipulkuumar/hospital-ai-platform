
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { CreatePatientDto } from './dto/create-patient.dto.js';
import { UpdatePatientDto } from './dto/update-patient.dto.js';

@Injectable()
export class PatientsService {
    constructor(
        private readonly prisma: PrismaService,
    ) { }

    private hasPrismaErrorCode(error: unknown, code: string): boolean {
        return (
            typeof error === 'object' &&
            error !== null &&
            'code' in error &&
            error.code === code
        );
    }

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

    async findAll() {
        return this.prisma.patient.findMany({
            orderBy: { createdAt: 'desc' },
        });
    }

    async findOne(id: string) {
        const patient = await this.prisma.patient.findUnique({
            where: { id },
        });

        if (!patient) {
            throw new NotFoundException(`Patient with ID "${id}" not found`);
        }

        return patient;
    }

    async update(id: string, dto: UpdatePatientDto) {
        if (
            dto.patientNumber === undefined &&
            dto.firstName === undefined &&
            dto.lastName === undefined &&
            dto.dateOfBirth === undefined &&
            dto.gender === undefined &&
            dto.phone === undefined
        ) {
            throw new BadRequestException(
                'At least one field must be provided to update a patient',
            );
        }

        const dateOfBirth =
            dto.dateOfBirth === undefined
                ? undefined
                : dto.dateOfBirth === null
                  ? null
                  : new Date(dto.dateOfBirth);

        try {
            return await this.prisma.patient.update({
                where: { id },
                data: {
                    patientNumber: dto.patientNumber,
                    firstName: dto.firstName,
                    lastName: dto.lastName,
                    dateOfBirth,
                    gender: dto.gender,
                    phone: dto.phone,
                },
            });
        } catch (error) {
            if (this.hasPrismaErrorCode(error, 'P2025')) {
                throw new NotFoundException(
                    `Patient with ID "${id}" not found`,
                );
            }

            if (this.hasPrismaErrorCode(error, 'P2002')) {
                throw new ConflictException(
                    'Patient number already exists',
                );
            }

            throw error;
        }
    }
}
