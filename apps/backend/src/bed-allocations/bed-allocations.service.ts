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
import { CreateBedAllocationDto } from './dto/create-bed-allocation.dto.js';

const ELIGIBLE_ADMISSION_STATUSES: readonly AdmissionStatus[] = [
  AdmissionStatus.CONFIRMED,
  AdmissionStatus.ADMITTED,
];

@Injectable()
export class BedAllocationsService {
  constructor(private readonly prisma: PrismaService) {}

  private hasPrismaErrorCode(error: unknown, code: string): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === code
    );
  }

  private getUniqueConstraintConflictMessage(error: unknown): string {
    const meta =
      typeof error === 'object' && error !== null && 'meta' in error
        ? (error as { meta?: { target?: unknown } }).meta
        : undefined;
    const target = meta?.target;
    const targetText = Array.isArray(target)
      ? target.join(',')
      : typeof target === 'string'
        ? target
        : '';

    if (
      targetText.includes('bedId') ||
      targetText.includes('BedAllocation_bedId_active_unique')
    ) {
      return 'Bed already has an active allocation';
    }

    if (
      targetText.includes('admissionId') ||
      targetText.includes('BedAllocation_admissionId_active_unique')
    ) {
      return 'Admission already has an active allocation';
    }

    return 'Active bed allocation already exists for this bed or admission';
  }

  async allocate(dto: CreateBedAllocationDto) {
    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const admission = await tx.admission.findUnique({
            where: { id: dto.admissionId },
          });

          if (!admission) {
            throw new NotFoundException(
              `Admission with ID "${dto.admissionId}" not found`,
            );
          }

          if (!ELIGIBLE_ADMISSION_STATUSES.includes(admission.status)) {
            throw new ConflictException(
              `Admission "${dto.admissionId}" with status ${admission.status} is not eligible for bed allocation; must be CONFIRMED or ADMITTED`,
            );
          }

          const bed = await tx.bed.findUnique({
            where: { id: dto.bedId },
            include: {
              ward: {
                select: {
                  departmentId: true,
                },
              },
            },
          });

          if (!bed) {
            throw new NotFoundException(`Bed with ID "${dto.bedId}" not found`);
          }

          if (bed.ward.departmentId !== admission.departmentId) {
            throw new BadRequestException(
              `Bed "${bed.bedNumber}" belongs to department "${bed.ward.departmentId}" which does not match admission department "${admission.departmentId}"`,
            );
          }

          if (bed.status !== BedStatus.AVAILABLE) {
            throw new ConflictException(
              `Bed "${bed.bedNumber}" is not available (current status: ${bed.status})`,
            );
          }

          // Lock the admission row and re-verify eligibility and matching department atomically.
          const admissionLock = await tx.admission.updateMany({
            where: {
              id: dto.admissionId,
              departmentId: bed.ward.departmentId,
              status: {
                in: [...ELIGIBLE_ADMISSION_STATUSES],
              },
            },
            data: {
              updatedAt: new Date(),
            },
          });

          if (admissionLock.count !== 1) {
            throw new ConflictException(
              `Admission "${dto.admissionId}" is no longer eligible or its department no longer matches bed "${bed.bedNumber}"`,
            );
          }

          const existingAdmissionAllocation = await tx.bedAllocation.findFirst({
            where: {
              admissionId: dto.admissionId,
              status: AllocationStatus.ACTIVE,
            },
          });

          if (existingAdmissionAllocation) {
            throw new ConflictException(
              `Admission "${dto.admissionId}" already has an active bed allocation ("${existingAdmissionAllocation.id}")`,
            );
          }

          const existingBedAllocation = await tx.bedAllocation.findFirst({
            where: {
              bedId: dto.bedId,
              status: AllocationStatus.ACTIVE,
            },
          });

          if (existingBedAllocation) {
            throw new ConflictException(
              `Bed "${bed.bedNumber}" already has an active allocation ("${existingBedAllocation.id}")`,
            );
          }

          // Atomically claim the bed only if it is still AVAILABLE.
          const claimedBed = await tx.bed.updateMany({
            where: {
              id: dto.bedId,
              status: BedStatus.AVAILABLE,
            },
            data: {
              status: BedStatus.OCCUPIED,
            },
          });

          if (claimedBed.count !== 1) {
            throw new ConflictException(
              `Bed "${bed.bedNumber}" was concurrently claimed or is no longer available`,
            );
          }

          return await tx.bedAllocation.create({
            data: {
              admissionId: dto.admissionId,
              bedId: dto.bedId,
              status: AllocationStatus.ACTIVE,
            },
          });
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );
    } catch (error) {
      if (this.hasPrismaErrorCode(error, 'P2034')) {
        throw new ConflictException(
          'Concurrent bed allocation conflict detected; please retry',
        );
      }

      if (this.hasPrismaErrorCode(error, 'P2002')) {
        throw new ConflictException(
          this.getUniqueConstraintConflictMessage(error),
        );
      }

      if (this.hasPrismaErrorCode(error, 'P2003')) {
        throw new NotFoundException(
          'Referenced admission or bed does not exist',
        );
      }

      throw error;
    }
  }

  async findAll() {
    return this.prisma.bedAllocation.findMany({
      orderBy: { allocatedAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const allocation = await this.prisma.bedAllocation.findUnique({
      where: { id },
    });

    if (!allocation) {
      throw new NotFoundException(`Bed allocation with ID "${id}" not found`);
    }

    return allocation;
  }

  async release(id: string) {
    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const allocation = await tx.bedAllocation.findUnique({
            where: { id },
          });

          if (!allocation) {
            throw new NotFoundException(
              `Bed allocation with ID "${id}" not found`,
            );
          }

          if (allocation.status !== AllocationStatus.ACTIVE) {
            throw new ConflictException(
              `Cannot release bed allocation "${id}" because its status is ${allocation.status}`,
            );
          }

          // Atomically transition from ACTIVE -> RELEASED so concurrent release calls cannot double-release.
          const releaseResult = await tx.bedAllocation.updateMany({
            where: {
              id,
              status: AllocationStatus.ACTIVE,
            },
            data: {
              status: AllocationStatus.RELEASED,
              releasedAt: new Date(),
            },
          });

          if (releaseResult.count !== 1) {
            throw new ConflictException(
              `Bed allocation "${id}" was concurrently released or cancelled`,
            );
          }

          const bedReleaseResult = await tx.bed.updateMany({
            where: {
              id: allocation.bedId,
              status: BedStatus.OCCUPIED,
            },
            data: { status: BedStatus.AVAILABLE },
          });

          if (bedReleaseResult.count !== 1) {
            const currentBed = await tx.bed.findUnique({
              where: { id: allocation.bedId },
            });

            if (!currentBed) {
              throw new NotFoundException(
                `Bed with ID "${allocation.bedId}" not found`,
              );
            }

            throw new ConflictException(
              `Cannot release bed allocation "${id}" because bed "${currentBed.bedNumber}" is in status ${currentBed.status} rather than OCCUPIED`,
            );
          }

          const updatedAllocation = await tx.bedAllocation.findUnique({
            where: { id },
          });

          if (!updatedAllocation) {
            throw new NotFoundException(
              `Bed allocation with ID "${id}" not found`,
            );
          }

          return updatedAllocation;
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );
    } catch (error) {
      if (this.hasPrismaErrorCode(error, 'P2034')) {
        throw new ConflictException(
          'Concurrent bed allocation release conflict detected; please retry',
        );
      }

      if (this.hasPrismaErrorCode(error, 'P2025')) {
        throw new NotFoundException(
          `Bed allocation "${id}" or its associated bed was not found`,
        );
      }

      throw error;
    }
  }
}
