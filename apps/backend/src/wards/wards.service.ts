import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '../generated/prisma/client.js';
import { AllocationStatus } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateWardDto } from './dto/create-ward.dto.js';
import { UpdateWardDto } from './dto/update-ward.dto.js';

@Injectable()
export class WardsService {
  constructor(private readonly prisma: PrismaService) {}

  private hasPrismaErrorCode(error: unknown, code: string): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === code
    );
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

  async create(dto: CreateWardDto) {
    await this.ensureDepartmentExists(dto.departmentId);

    try {
      return await this.prisma.ward.create({
        data: {
          name: dto.name,
          departmentId: dto.departmentId,
        },
      });
    } catch (error) {
      if (this.hasPrismaErrorCode(error, 'P2002')) {
        throw new ConflictException(
          `Ward "${dto.name}" already exists in this department`,
        );
      }

      if (this.hasPrismaErrorCode(error, 'P2003')) {
        throw new NotFoundException(
          `Department with ID "${dto.departmentId}" not found`,
        );
      }

      throw error;
    }
  }

  async findAll() {
    return this.prisma.ward.findMany({
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    const ward = await this.prisma.ward.findUnique({
      where: { id },
    });

    if (!ward) {
      throw new NotFoundException(`Ward with ID "${id}" not found`);
    }

    return ward;
  }

  async update(id: string, dto: UpdateWardDto) {
    if (dto.name === undefined && dto.departmentId === undefined) {
      throw new BadRequestException(
        'At least one field must be provided to update a ward',
      );
    }

    let wardNameForConflict = dto.name ?? '';

    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const existingWard = await tx.ward.findUnique({
            where: { id },
          });

          if (!existingWard) {
            throw new NotFoundException(`Ward with ID "${id}" not found`);
          }

          wardNameForConflict = dto.name ?? existingWard.name;

          if (dto.departmentId !== undefined) {
            const department = await tx.department.findUnique({
              where: { id: dto.departmentId },
            });

            if (!department) {
              throw new NotFoundException(
                `Department with ID "${dto.departmentId}" not found`,
              );
            }

            if (dto.departmentId !== existingWard.departmentId) {
              const activeAllocation = await tx.bedAllocation.findFirst({
                where: {
                  status: AllocationStatus.ACTIVE,
                  bed: {
                    wardId: id,
                  },
                },
              });

              if (activeAllocation) {
                throw new ConflictException(
                  `Cannot change department of ward "${existingWard.name}" while one of its beds has an active allocation ("${activeAllocation.id}")`,
                );
              }
            }
          }

          return await tx.ward.update({
            where: { id },
            data: {
              name: dto.name,
              departmentId: dto.departmentId,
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
          'Concurrent ward update conflict detected; please retry',
        );
      }

      if (this.hasPrismaErrorCode(error, 'P2025')) {
        throw new NotFoundException(`Ward with ID "${id}" not found`);
      }

      if (this.hasPrismaErrorCode(error, 'P2002')) {
        throw new ConflictException(
          `Ward "${wardNameForConflict}" already exists in this department`,
        );
      }

      if (this.hasPrismaErrorCode(error, 'P2003')) {
        throw new NotFoundException(
          `Department with ID "${dto.departmentId}" not found`,
        );
      }

      throw error;
    }
  }

  async remove(id: string) {
    const ward = await this.prisma.ward.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            beds: true,
          },
        },
      },
    });

    if (!ward) {
      throw new NotFoundException(`Ward with ID "${id}" not found`);
    }

    const { beds } = ward._count;
    if (beds > 0) {
      throw new ConflictException(
        `Cannot delete ward "${ward.name}" because it has ${beds} bed(s)`,
      );
    }

    try {
      const deleted = await this.prisma.ward.delete({
        where: { id },
      });

      return {
        message: `Ward "${deleted.name}" deleted successfully`,
        id: deleted.id,
      };
    } catch (error) {
      if (this.hasPrismaErrorCode(error, 'P2025')) {
        throw new NotFoundException(`Ward with ID "${id}" not found`);
      }

      if (this.hasPrismaErrorCode(error, 'P2003')) {
        throw new ConflictException(
          `Cannot delete ward "${ward.name}" because it still has dependent records`,
        );
      }

      throw error;
    }
  }
}
