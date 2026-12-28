import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '../generated/prisma/client.js';
import { AllocationStatus, BedStatus } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBedDto } from './dto/create-bed.dto.js';
import { UpdateBedDto } from './dto/update-bed.dto.js';

@Injectable()
export class BedsService {
  constructor(private readonly prisma: PrismaService) {}

  private hasPrismaErrorCode(error: unknown, code: string): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === code
    );
  }

  private async ensureWardExists(wardId: string): Promise<void> {
    const ward = await this.prisma.ward.findUnique({
      where: { id: wardId },
    });

    if (!ward) {
      throw new NotFoundException(`Ward with ID "${wardId}" not found`);
    }
  }

  async create(dto: CreateBedDto) {
    await this.ensureWardExists(dto.wardId);

    try {
      return await this.prisma.bed.create({
        data: {
          bedNumber: dto.bedNumber,
          bedType: dto.bedType,
          wardId: dto.wardId,
          status: dto.status,
        },
      });
    } catch (error) {
      if (this.hasPrismaErrorCode(error, 'P2002')) {
        throw new ConflictException(
          `Bed number "${dto.bedNumber}" already exists`,
        );
      }

      if (this.hasPrismaErrorCode(error, 'P2003')) {
        throw new NotFoundException(`Ward with ID "${dto.wardId}" not found`);
      }

      throw error;
    }
  }

  async findAll() {
    return this.prisma.bed.findMany({
      orderBy: { bedNumber: 'asc' },
    });
  }

  async findOne(id: string) {
    const bed = await this.prisma.bed.findUnique({
      where: { id },
    });

    if (!bed) {
      throw new NotFoundException(`Bed with ID "${id}" not found`);
    }

    return bed;
  }

  async update(id: string, dto: UpdateBedDto) {
    if (
      dto.bedNumber === undefined &&
      dto.bedType === undefined &&
      dto.wardId === undefined &&
      dto.status === undefined
    ) {
      throw new BadRequestException(
        'At least one field must be provided to update a bed',
      );
    }

    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const existingBed = await tx.bed.findUnique({
            where: { id },
          });

          if (!existingBed) {
            throw new NotFoundException(`Bed with ID "${id}" not found`);
          }

          const isChangingStatusFromOccupied =
            dto.status !== undefined && dto.status !== BedStatus.OCCUPIED;
          const isChangingWard =
            dto.wardId !== undefined && dto.wardId !== existingBed.wardId;

          if (isChangingStatusFromOccupied || isChangingWard) {
            const activeAllocation = await tx.bedAllocation.findFirst({
              where: {
                bedId: id,
                status: AllocationStatus.ACTIVE,
              },
            });

            if (activeAllocation) {
              if (isChangingStatusFromOccupied) {
                throw new ConflictException(
                  `Cannot change status of bed "${existingBed.bedNumber}" to ${dto.status} while it has an active allocation`,
                );
              }

              throw new ConflictException(
                `Cannot change ward of bed "${existingBed.bedNumber}" while it has an active allocation`,
              );
            }
          }

          if (dto.wardId !== undefined) {
            const ward = await tx.ward.findUnique({
              where: { id: dto.wardId },
            });

            if (!ward) {
              throw new NotFoundException(
                `Ward with ID "${dto.wardId}" not found`,
              );
            }
          }

          return await tx.bed.update({
            where: { id },
            data: {
              bedNumber: dto.bedNumber,
              bedType: dto.bedType,
              wardId: dto.wardId,
              status: dto.status,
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
          'Concurrent bed update conflict detected; please retry',
        );
      }

      if (this.hasPrismaErrorCode(error, 'P2025')) {
        throw new NotFoundException(`Bed with ID "${id}" not found`);
      }

      if (this.hasPrismaErrorCode(error, 'P2002')) {
        throw new ConflictException(
          `Bed number "${dto.bedNumber}" already exists`,
        );
      }

      if (this.hasPrismaErrorCode(error, 'P2003')) {
        throw new NotFoundException(`Ward with ID "${dto.wardId}" not found`);
      }

      throw error;
    }
  }

  async remove(id: string) {
    const bed = await this.prisma.bed.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            allocations: {
              where: {
                status: AllocationStatus.ACTIVE,
              },
            },
          },
        },
      },
    });

    if (!bed) {
      throw new NotFoundException(`Bed with ID "${id}" not found`);
    }

    if (bed.status === BedStatus.OCCUPIED) {
      throw new ConflictException(
        `Cannot delete bed "${bed.bedNumber}" because it is currently occupied`,
      );
    }

    const activeAllocations = bed._count.allocations;
    if (activeAllocations > 0) {
      throw new ConflictException(
        `Cannot delete bed "${bed.bedNumber}" because it has ${activeAllocations} active allocation(s)`,
      );
    }

    try {
      const deleted = await this.prisma.bed.delete({
        where: { id },
      });

      return {
        message: `Bed "${deleted.bedNumber}" deleted successfully`,
        id: deleted.id,
      };
    } catch (error) {
      if (this.hasPrismaErrorCode(error, 'P2025')) {
        throw new NotFoundException(`Bed with ID "${id}" not found`);
      }

      if (this.hasPrismaErrorCode(error, 'P2003')) {
        throw new ConflictException(
          `Cannot delete bed "${bed.bedNumber}" because it still has dependent records`,
        );
      }

      throw error;
    }
  }
}
