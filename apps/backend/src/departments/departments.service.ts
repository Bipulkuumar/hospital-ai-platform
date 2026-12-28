import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { CreateDepartmentDto } from './dto/create-department.dto.js';
import { UpdateDepartmentDto } from './dto/update-department.dto.js';

@Injectable()
export class DepartmentsService {
  constructor(private readonly prisma: PrismaService) {}

  private hasPrismaErrorCode(error: unknown, code: string): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === code
    );
  }

  async create(dto: CreateDepartmentDto) {
    try {
      return await this.prisma.department.create({
        data: {
          name: dto.name,
          description: dto.description,
        },
      });
    } catch (error) {
      if (this.hasPrismaErrorCode(error, 'P2002')) {
        throw new ConflictException('Department name already exists');
      }

      throw error;
    }
  }

  async findAll() {
    return this.prisma.department.findMany({
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    const department = await this.prisma.department.findUnique({
      where: { id },
    });

    if (!department) {
      throw new NotFoundException(`Department with ID "${id}" not found`);
    }

    return department;
  }

  async update(id: string, dto: UpdateDepartmentDto) {
    if (dto.name === undefined && dto.description === undefined) {
      throw new BadRequestException(
        'At least one field must be provided to update a department',
      );
    }

    try {
      return await this.prisma.department.update({
        where: { id },
        data: {
          name: dto.name,
          description: dto.description,
        },
      });
    } catch (error) {
      if (this.hasPrismaErrorCode(error, 'P2025')) {
        throw new NotFoundException(`Department with ID "${id}" not found`);
      }

      if (this.hasPrismaErrorCode(error, 'P2002')) {
        throw new ConflictException('Department name already exists');
      }

      throw error;
    }
  }

  async remove(id: string) {
    const department = await this.prisma.department.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            wards: true,
            admissions: true,
          },
        },
      },
    });

    if (!department) {
      throw new NotFoundException(`Department with ID "${id}" not found`);
    }

    const { wards, admissions } = department._count;
    if (wards > 0 || admissions > 0) {
      throw new ConflictException(
        `Cannot delete department "${department.name}" because it has ${wards} ward(s) and ${admissions} admission(s)`,
      );
    }

    try {
      const deleted = await this.prisma.department.delete({
        where: { id },
      });

      return {
        message: `Department "${deleted.name}" deleted successfully`,
        id: deleted.id,
      };
    } catch (error) {
      if (this.hasPrismaErrorCode(error, 'P2025')) {
        throw new NotFoundException(`Department with ID "${id}" not found`);
      }

      if (this.hasPrismaErrorCode(error, 'P2003')) {
        throw new ConflictException(
          `Cannot delete department "${department.name}" because it still has dependent records`,
        );
      }

      throw error;
    }
  }
}
