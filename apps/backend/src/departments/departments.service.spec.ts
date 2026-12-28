import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PrismaService } from '../prisma/prisma.service.js';
import { DepartmentsService } from './departments.service.js';

describe('DepartmentsService', () => {
  let service: DepartmentsService;
  let prisma: {
    department: {
      create: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
  };

  const sampleDepartment = {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Cardiology',
    description: 'Heart and vascular care',
    createdAt: new Date('2026-12-28T00:00:00.000Z'),
  };

  beforeEach(async () => {
    prisma = {
      department: {
        create: vi.fn(),
        findMany: vi.fn(),
        findUnique: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DepartmentsService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<DepartmentsService>(DepartmentsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('creates a department', async () => {
      prisma.department.create.mockResolvedValue(sampleDepartment);

      const result = await service.create({
        name: 'Cardiology',
        description: 'Heart and vascular care',
      });

      expect(prisma.department.create).toHaveBeenCalledWith({
        data: {
          name: 'Cardiology',
          description: 'Heart and vascular care',
        },
      });
      expect(result).toEqual(sampleDepartment);
    });

    it('throws ConflictException (409) when department name already exists', async () => {
      prisma.department.create.mockRejectedValue({ code: 'P2002' });

      await expect(
        service.create({ name: 'Cardiology' }),
      ).rejects.toThrow(ConflictException);
    });

    it('rethrows unexpected database errors', async () => {
      prisma.department.create.mockRejectedValue(new Error('DB connection lost'));

      await expect(
        service.create({ name: 'Cardiology' }),
      ).rejects.toThrow('DB connection lost');
    });
  });

  describe('findAll', () => {
    it('returns departments ordered by name ascending', async () => {
      prisma.department.findMany.mockResolvedValue([sampleDepartment]);

      const result = await service.findAll();

      expect(prisma.department.findMany).toHaveBeenCalledWith({
        orderBy: { name: 'asc' },
      });
      expect(result).toEqual([sampleDepartment]);
    });
  });

  describe('findOne', () => {
    it('returns a department when found', async () => {
      prisma.department.findUnique.mockResolvedValue(sampleDepartment);

      const result = await service.findOne(sampleDepartment.id);

      expect(prisma.department.findUnique).toHaveBeenCalledWith({
        where: { id: sampleDepartment.id },
      });
      expect(result).toEqual(sampleDepartment);
    });

    it('throws NotFoundException (404) when department does not exist', async () => {
      prisma.department.findUnique.mockResolvedValue(null);

      await expect(service.findOne(sampleDepartment.id)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('throws BadRequestException (400) when body is empty', async () => {
      await expect(service.update(sampleDepartment.id, {})).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.department.update).not.toHaveBeenCalled();
    });

    it('updates a department when valid fields are provided', async () => {
      const updated = { ...sampleDepartment, name: 'Neurology' };
      prisma.department.update.mockResolvedValue(updated);

      const result = await service.update(sampleDepartment.id, {
        name: 'Neurology',
      });

      expect(prisma.department.update).toHaveBeenCalledWith({
        where: { id: sampleDepartment.id },
        data: {
          name: 'Neurology',
          description: undefined,
        },
      });
      expect(result).toEqual(updated);
    });

    it('throws NotFoundException (404) when updating a nonexistent department', async () => {
      prisma.department.update.mockRejectedValue({ code: 'P2025' });

      await expect(
        service.update(sampleDepartment.id, { name: 'Neurology' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws ConflictException (409) when updated name duplicates another department', async () => {
      prisma.department.update.mockRejectedValue({ code: 'P2002' });

      await expect(
        service.update(sampleDepartment.id, { name: 'Cardiology' }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('remove', () => {
    it('deletes a department with no dependent wards or admissions', async () => {
      prisma.department.findUnique.mockResolvedValue({
        ...sampleDepartment,
        _count: { wards: 0, admissions: 0 },
      });
      prisma.department.delete.mockResolvedValue(sampleDepartment);

      const result = await service.remove(sampleDepartment.id);

      expect(prisma.department.delete).toHaveBeenCalledWith({
        where: { id: sampleDepartment.id },
      });
      expect(result).toEqual({
        message: 'Department "Cardiology" deleted successfully',
        id: sampleDepartment.id,
      });
    });

    it('throws NotFoundException (404) when department does not exist', async () => {
      prisma.department.findUnique.mockResolvedValue(null);

      await expect(service.remove(sampleDepartment.id)).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.department.delete).not.toHaveBeenCalled();
    });

    it('throws ConflictException (409) when dependent wards exist', async () => {
      prisma.department.findUnique.mockResolvedValue({
        ...sampleDepartment,
        _count: { wards: 2, admissions: 0 },
      });

      await expect(service.remove(sampleDepartment.id)).rejects.toThrow(
        ConflictException,
      );
      expect(prisma.department.delete).not.toHaveBeenCalled();
    });

    it('throws ConflictException (409) when dependent admissions exist', async () => {
      prisma.department.findUnique.mockResolvedValue({
        ...sampleDepartment,
        _count: { wards: 0, admissions: 3 },
      });

      await expect(service.remove(sampleDepartment.id)).rejects.toThrow(
        ConflictException,
      );
      expect(prisma.department.delete).not.toHaveBeenCalled();
    });

    it('throws ConflictException (409) if database foreign key constraint (P2003) triggers concurrently', async () => {
      prisma.department.findUnique.mockResolvedValue({
        ...sampleDepartment,
        _count: { wards: 0, admissions: 0 },
      });
      prisma.department.delete.mockRejectedValue({ code: 'P2003' });

      await expect(service.remove(sampleDepartment.id)).rejects.toThrow(
        ConflictException,
      );
    });
  });
});
