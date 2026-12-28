import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '../generated/prisma/client.js';
import {
  AdmissionStatus,
  AllocationStatus,
  BedStatus,
} from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateAdmissionDto } from './dto/create-admission.dto.js';
import { UpdateAdmissionDto } from './dto/update-admission.dto.js';

const ACTIVE_ADMISSION_STATUSES: readonly AdmissionStatus[] = [
  AdmissionStatus.REQUESTED,
  AdmissionStatus.CONFIRMED,
  AdmissionStatus.ADMITTED,
];

const ALLOWED_STATUS_TRANSITIONS: Record<
  AdmissionStatus,
  readonly AdmissionStatus[]
> = {
  [AdmissionStatus.REQUESTED]: [
    AdmissionStatus.CONFIRMED,
    AdmissionStatus.ADMITTED,
    AdmissionStatus.CANCELLED,
  ],
  [AdmissionStatus.CONFIRMED]: [
    AdmissionStatus.ADMITTED,
    AdmissionStatus.CANCELLED,
  ],
  [AdmissionStatus.ADMITTED]: [AdmissionStatus.DISCHARGED],
  [AdmissionStatus.DISCHARGED]: [],
  [AdmissionStatus.CANCELLED]: [],
};

@Injectable()
export class AdmissionsService {
  constructor(private readonly prisma: PrismaService) {}

  private hasPrismaErrorCode(error: unknown, code: string): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === code
    );
  }

  private async ensurePatientExists(patientId: string): Promise<void> {
    const patient = await this.prisma.patient.findUnique({
      where: { id: patientId },
    });

    if (!patient) {
      throw new NotFoundException(`Patient with ID "${patientId}" not found`);
    }
  }

  private async ensureDepartmentExists(departmentId: string): Promise<void> {
    const department = await this.prisma.department.findUnique({
      where: { id: departmentId },
    });

    if (!department) {
      throw new NotFoundException(
        `Department with ID "${departmentId}" not found`,
      );
    }
  }

  async create(dto: CreateAdmissionDto) {
    await this.ensurePatientExists(dto.patientId);
    await this.ensureDepartmentExists(dto.departmentId);

    const activeAdmission = await this.prisma.admission.findFirst({
      where: {
        patientId: dto.patientId,
        status: {
          in: [...ACTIVE_ADMISSION_STATUSES],
        },
      },
    });

    if (activeAdmission) {
      throw new ConflictException(
        `Patient "${dto.patientId}" already has an active admission ("${activeAdmission.id}") with status ${activeAdmission.status}`,
      );
    }

    try {
      return await this.prisma.admission.create({
        data: {
          patientId: dto.patientId,
          departmentId: dto.departmentId,
          admissionType: dto.admissionType,
          admissionDate: dto.admissionDate
            ? new Date(dto.admissionDate)
            : undefined,
        },
      });
    } catch (error) {
      if (this.hasPrismaErrorCode(error, 'P2003')) {
        throw new NotFoundException(
          'Referenced patient or department does not exist',
        );
      }

      throw error;
    }
  }

  async findAll() {
    return this.prisma.admission.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const admission = await this.prisma.admission.findUnique({
      where: { id },
    });

    if (!admission) {
      throw new NotFoundException(`Admission with ID "${id}" not found`);
    }

    return admission;
  }

  async update(id: string, dto: UpdateAdmissionDto) {
    if (
      dto.departmentId === undefined &&
      dto.admissionDate === undefined &&
      dto.admissionType === undefined &&
      dto.status === undefined &&
      dto.dischargeDate === undefined
    ) {
      throw new BadRequestException(
        'At least one field must be provided to update an admission',
      );
    }

    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const existingAdmission = await tx.admission.findUnique({
            where: { id },
          });

          if (!existingAdmission) {
            throw new NotFoundException(`Admission with ID "${id}" not found`);
          }

          if (
            existingAdmission.status === AdmissionStatus.DISCHARGED ||
            existingAdmission.status === AdmissionStatus.CANCELLED
          ) {
            throw new ConflictException(
              `Cannot modify an admission with status ${existingAdmission.status}`,
            );
          }

          if (
            dto.status !== undefined &&
            dto.status !== existingAdmission.status
          ) {
            const allowedTargets =
              ALLOWED_STATUS_TRANSITIONS[existingAdmission.status];
            if (!allowedTargets.includes(dto.status)) {
              throw new ConflictException(
                `Invalid admission status transition from ${existingAdmission.status} to ${dto.status}`,
              );
            }
          }

          const targetStatus = dto.status ?? existingAdmission.status;

          if (
            dto.dischargeDate !== undefined &&
            targetStatus !== AdmissionStatus.DISCHARGED
          ) {
            throw new BadRequestException(
              'dischargeDate can only be provided when marking an admission as DISCHARGED',
            );
          }

          const parsedAdmissionDate = dto.admissionDate
            ? new Date(dto.admissionDate)
            : undefined;
          const parsedDischargeDate = dto.dischargeDate
            ? new Date(dto.dischargeDate)
            : undefined;

          let effectiveDischargeDate: Date | null =
            existingAdmission.dischargeDate;

          if (targetStatus === AdmissionStatus.DISCHARGED) {
            effectiveDischargeDate =
              parsedDischargeDate ?? existingAdmission.dischargeDate;
            if (!effectiveDischargeDate) {
              throw new BadRequestException(
                'A valid dischargeDate is required when marking an admission as DISCHARGED',
              );
            }

            const effectiveAdmissionDate =
              parsedAdmissionDate ?? existingAdmission.admissionDate;
            if (effectiveDischargeDate < effectiveAdmissionDate) {
              throw new BadRequestException(
                'dischargeDate cannot be earlier than admissionDate',
              );
            }
          }

          if (dto.departmentId !== undefined) {
            const department = await tx.department.findUnique({
              where: { id: dto.departmentId },
            });

            if (!department) {
              throw new NotFoundException(
                `Department with ID "${dto.departmentId}" not found`,
              );
            }

            if (dto.departmentId !== existingAdmission.departmentId) {
              const activeAllocation = await tx.bedAllocation.findFirst({
                where: {
                  admissionId: id,
                  status: AllocationStatus.ACTIVE,
                },
              });

              if (activeAllocation) {
                throw new ConflictException(
                  `Cannot change department of admission "${id}" while it has an active bed allocation ("${activeAllocation.id}")`,
                );
              }
            }
          }

          const updatedAdmission = await tx.admission.update({
            where: { id },
            data: {
              departmentId: dto.departmentId,
              admissionDate: parsedAdmissionDate,
              admissionType: dto.admissionType,
              status: dto.status,
              dischargeDate: parsedDischargeDate,
            },
          });

          if (
            dto.status === AdmissionStatus.DISCHARGED ||
            dto.status === AdmissionStatus.CANCELLED
          ) {
            const activeAllocation = await tx.bedAllocation.findFirst({
              where: {
                admissionId: id,
                status: AllocationStatus.ACTIVE,
              },
            });

            if (activeAllocation) {
              const nextAllocationStatus =
                dto.status === AdmissionStatus.DISCHARGED
                  ? AllocationStatus.RELEASED
                  : AllocationStatus.CANCELLED;

              const releasedAt =
                dto.status === AdmissionStatus.DISCHARGED &&
                effectiveDischargeDate &&
                !Number.isNaN(effectiveDischargeDate.getTime())
                  ? effectiveDischargeDate
                  : new Date();

              const allocationUpdate = await tx.bedAllocation.updateMany({
                where: {
                  id: activeAllocation.id,
                  status: AllocationStatus.ACTIVE,
                },
                data: {
                  status: nextAllocationStatus,
                  releasedAt,
                },
              });

              if (allocationUpdate.count !== 1) {
                throw new ConflictException(
                  `Active bed allocation "${activeAllocation.id}" for admission "${id}" was modified concurrently`,
                );
              }

              const bedRelease = await tx.bed.updateMany({
                where: {
                  id: activeAllocation.bedId,
                  status: BedStatus.OCCUPIED,
                },
                data: {
                  status: BedStatus.AVAILABLE,
                },
              });

              if (bedRelease.count !== 1) {
                throw new ConflictException(
                  `Allocated bed "${activeAllocation.bedId}" is not in OCCUPIED status; aborting admission update`,
                );
              }
            }
          }

          return updatedAdmission;
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );
    } catch (error) {
      if (this.hasPrismaErrorCode(error, 'P2034')) {
        throw new ConflictException(
          'Concurrent admission update conflict detected; please retry',
        );
      }

      if (this.hasPrismaErrorCode(error, 'P2025')) {
        throw new NotFoundException(`Admission with ID "${id}" not found`);
      }

      if (this.hasPrismaErrorCode(error, 'P2003')) {
        throw new NotFoundException(
          `Department with ID "${dto.departmentId}" not found`,
        );
      }

      throw error;
    }
  }
}
