import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Prisma } from '../generated/prisma/client.js';
import { AllocationStatus } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { WardsService } from './wards.service.js';

describe('WardsService', () => {
  let service: WardsService;
  let txMock: {
    department: {
      findUnique: ReturnType<typeof vi.fn>;
    };
    ward: {
      findUnique: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
    };
    bedAllocation: {
      findFirst: ReturnType<typeof vi.fn>;
    };
  };
  let prisma: {
    $transaction: ReturnType<typeof vi.fn>;
    department: {
      findUnique: ReturnType<typeof vi.fn>;
    };
    ward: {
      create: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
  };

  const sampleDepartmentId = '11111111-1111-4111-8111-111111111111';
  const otherDepartmentId = '22222222-2222-4222-8222-222222222222';
  const sampleAllocationId = '44444444-4444-4444-8444-444444444444';
  const sampleWard = {
    id: '33333333-3333-4333-8333-333333333333',
    name: 'ICU-A',
    departmentId: sampleDepartmentId,
    createdAt: new Date('2026-12-28T00:00:00.000Z'),
  };

  beforeEach(async () => {
    txMock = {
      department: {
        findUnique: vi.fn(),
      },
      ward: {
        findUnique: vi.fn(),
        update: vi.fn(),
      },
      bedAllocation: {
        findFirst: vi.fn(),
      },
    };

    prisma = {
      $transaction: vi.fn(
        async (fn: (tx: typeof txMock) => Promise<unknown>) => fn(txMock),
      ),
      department: {
        findUnique: vi.fn(),
      },
      ward: {
        create: vi.fn(),
        findMany: vi.fn(),
        findUnique: vi.fn(),
        delete: vi.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WardsService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<WardsService>(WardsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('creates a ward when department exists', async () => {
      prisma.department.findUnique.mockResolvedValue({
        id: sampleDepartmentId,
        name: 'Cardiology',
      });
      prisma.ward.create.mockResolvedValue(sampleWard);

      const result = await service.create({
        name: 'ICU-A',
        departmentId: sampleDepartmentId,
      });

      expect(prisma.department.findUnique).toHaveBeenCalledWith({
        where: { id: sampleDepartmentId },
      });
      expect(prisma.ward.create).toHaveBeenCalledWith({
        data: {
          name: 'ICU-A',
          departmentId: sampleDepartmentId,
        },
      });
      expect(result).toEqual(sampleWard);
    });

    it('throws NotFoundException (404) when department does not exist', async () => {
      prisma.department.findUnique.mockResolvedValue(null);

      await expect(
        service.create({
          name: 'ICU-A',
          departmentId: sampleDepartmentId,
        }),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.ward.create).not.toHaveBeenCalled();
    });

    it('throws ConflictException (409) when ward name already exists in the department', async () => {
      prisma.department.findUnique.mockResolvedValue({
        id: sampleDepartmentId,
        name: 'Cardiology',
      });
      prisma.ward.create.mockRejectedValue({ code: 'P2002' });

      await expect(
        service.create({
          name: 'ICU-A',
          departmentId: sampleDepartmentId,
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('throws NotFoundException (404) if department is removed concurrently (P2003)', async () => {
      prisma.department.findUnique.mockResolvedValue({
        id: sampleDepartmentId,
        name: 'Cardiology',
      });
      prisma.ward.create.mockRejectedValue({ code: 'P2003' });

      await expect(
        service.create({
          name: 'ICU-A',
          departmentId: sampleDepartmentId,
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('rethrows unexpected database errors', async () => {
      prisma.department.findUnique.mockResolvedValue({
        id: sampleDepartmentId,
        name: 'Cardiology',
      });
      prisma.ward.create.mockRejectedValue(new Error('DB connection lost'));

      await expect(
        service.create({
          name: 'ICU-A',
          departmentId: sampleDepartmentId,
        }),
      ).rejects.toThrow('DB connection lost');
    });
  });

  describe('findAll', () => {
    it('returns wards ordered by name ascending', async () => {
      prisma.ward.findMany.mockResolvedValue([sampleWard]);

      const result = await service.findAll();

      expect(prisma.ward.findMany).toHaveBeenCalledWith({
        orderBy: { name: 'asc' },
      });
      expect(result).toEqual([sampleWard]);
    });
  });

  describe('findOne', () => {
    it('returns a ward when found', async () => {
      prisma.ward.findUnique.mockResolvedValue(sampleWard);

      const result = await service.findOne(sampleWard.id);

      expect(prisma.ward.findUnique).toHaveBeenCalledWith({
        where: { id: sampleWard.id },
      });
      expect(result).toEqual(sampleWard);
    });

    it('throws NotFoundException (404) when ward does not exist', async () => {
      prisma.ward.findUnique.mockResolvedValue(null);

      await expect(service.findOne(sampleWard.id)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('throws BadRequestException (400) when body is empty', async () => {
      await expect(service.update(sampleWard.id, {})).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('throws NotFoundException (404) when ward does not exist', async () => {
      txMock.ward.findUnique.mockResolvedValue(null);

      await expect(
        service.update(sampleWard.id, { name: 'ICU-B' }),
      ).rejects.toThrow(NotFoundException);
      expect(txMock.ward.update).not.toHaveBeenCalled();
    });

    it('throws NotFoundException (404) when target departmentId does not exist', async () => {
      txMock.ward.findUnique.mockResolvedValue(sampleWard);
      txMock.department.findUnique.mockResolvedValue(null);

      await expect(
        service.update(sampleWard.id, { departmentId: otherDepartmentId }),
      ).rejects.toThrow(NotFoundException);
      expect(txMock.ward.update).not.toHaveBeenCalled();
    });

    it('allows updating ward name while beds in the ward have active allocations', async () => {
      const updated = { ...sampleWard, name: 'ICU-B' };
      txMock.ward.findUnique.mockResolvedValue(sampleWard);
      txMock.ward.update.mockResolvedValue(updated);

      const result = await service.update(sampleWard.id, { name: 'ICU-B' });

      expect(prisma.$transaction).toHaveBeenCalledWith(
        expect.any(Function),
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
      expect(txMock.department.findUnique).not.toHaveBeenCalled();
      expect(txMock.bedAllocation.findFirst).not.toHaveBeenCalled();
      expect(txMock.ward.update).toHaveBeenCalledWith({
        where: { id: sampleWard.id },
        data: {
          name: 'ICU-B',
          departmentId: undefined,
        },
      });
      expect(result).toEqual(updated);
    });

    it('rejects changing departmentId with ConflictException (409) when a bed in the ward has an ACTIVE allocation', async () => {
      txMock.ward.findUnique.mockResolvedValue(sampleWard);
      txMock.department.findUnique.mockResolvedValue({
        id: otherDepartmentId,
        name: 'Neurology',
      });
      txMock.bedAllocation.findFirst.mockResolvedValue({
        id: sampleAllocationId,
        status: AllocationStatus.ACTIVE,
      });

      await expect(
        service.update(sampleWard.id, { departmentId: otherDepartmentId }),
      ).rejects.toThrow(ConflictException);

      expect(txMock.bedAllocation.findFirst).toHaveBeenCalledWith({
        where: {
          status: AllocationStatus.ACTIVE,
          bed: {
            wardId: sampleWard.id,
          },
        },
      });
      expect(txMock.ward.update).not.toHaveBeenCalled();
    });

    it('updates ward departmentId when target department exists and no active allocations exist', async () => {
      const updated = { ...sampleWard, departmentId: otherDepartmentId };
      txMock.ward.findUnique.mockResolvedValue(sampleWard);
      txMock.department.findUnique.mockResolvedValue({
        id: otherDepartmentId,
        name: 'Neurology',
      });
      txMock.bedAllocation.findFirst.mockResolvedValue(null);
      txMock.ward.update.mockResolvedValue(updated);

      const result = await service.update(sampleWard.id, {
        departmentId: otherDepartmentId,
      });

      expect(txMock.department.findUnique).toHaveBeenCalledWith({
        where: { id: otherDepartmentId },
      });
      expect(txMock.bedAllocation.findFirst).toHaveBeenCalledWith({
        where: {
          status: AllocationStatus.ACTIVE,
          bed: {
            wardId: sampleWard.id,
          },
        },
      });
      expect(txMock.ward.update).toHaveBeenCalledWith({
        where: { id: sampleWard.id },
        data: {
          name: undefined,
          departmentId: otherDepartmentId,
        },
      });
      expect(result).toEqual(updated);
    });

    it('rolls back ward update if transaction fails after staging changes', async () => {
      let committedWard = { ...sampleWard };

      prisma.$transaction.mockImplementation(
        async (fn: (tx: typeof txMock) => Promise<unknown>) => {
          let stagedWard = { ...committedWard };

          const localTx = {
            department: {
              findUnique: vi.fn().mockResolvedValue({
                id: otherDepartmentId,
                name: 'Neurology',
              }),
            },
            ward: {
              findUnique: vi.fn(async () => stagedWard),
              update: vi.fn(async () => {
                stagedWard = {
                  ...stagedWard,
                  departmentId: otherDepartmentId,
                };
                throw new Error('Simulated transaction failure');
              }),
            },
            bedAllocation: {
              findFirst: vi.fn().mockResolvedValue(null),
            },
          };

          const result = await fn(localTx as unknown as typeof txMock);
          committedWard = stagedWard;
          return result;
        },
      );

      await expect(
        service.update(sampleWard.id, { departmentId: otherDepartmentId }),
      ).rejects.toThrow('Simulated transaction failure');
      expect(committedWard.departmentId).toBe(sampleDepartmentId);
    });

    it('throws ConflictException (409) when updated name duplicates another ward in the same department (P2002)', async () => {
      txMock.ward.findUnique.mockResolvedValue(sampleWard);
      txMock.ward.update.mockRejectedValue({ code: 'P2002' });

      await expect(
        service.update(sampleWard.id, { name: 'General Ward' }),
      ).rejects.toThrow(ConflictException);
    });

    it('throws NotFoundException (404) if ward disappears concurrently (P2025)', async () => {
      txMock.ward.findUnique.mockResolvedValue(sampleWard);
      txMock.ward.update.mockRejectedValue({ code: 'P2025' });

      await expect(
        service.update(sampleWard.id, { name: 'ICU-B' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('maps Prisma P2034 serialization conflict to ConflictException (409)', async () => {
      prisma.$transaction.mockRejectedValueOnce({ code: 'P2034' });

      await expect(
        service.update(sampleWard.id, { departmentId: otherDepartmentId }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('remove', () => {
    it('deletes a ward with no dependent beds', async () => {
      prisma.ward.findUnique.mockResolvedValue({
        ...sampleWard,
        _count: { beds: 0 },
      });
      prisma.ward.delete.mockResolvedValue(sampleWard);

      const result = await service.remove(sampleWard.id);

      expect(prisma.ward.delete).toHaveBeenCalledWith({
        where: { id: sampleWard.id },
      });
      expect(result).toEqual({
        message: 'Ward "ICU-A" deleted successfully',
        id: sampleWard.id,
      });
    });

    it('throws NotFoundException (404) when ward does not exist', async () => {
      prisma.ward.findUnique.mockResolvedValue(null);

      await expect(service.remove(sampleWard.id)).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.ward.delete).not.toHaveBeenCalled();
    });

    it('throws ConflictException (409) when dependent beds exist', async () => {
      prisma.ward.findUnique.mockResolvedValue({
        ...sampleWard,
        _count: { beds: 4 },
      });

      await expect(service.remove(sampleWard.id)).rejects.toThrow(
        ConflictException,
      );
      expect(prisma.ward.delete).not.toHaveBeenCalled();
    });

    it('throws ConflictException (409) if foreign key constraint (P2003) triggers concurrently', async () => {
      prisma.ward.findUnique.mockResolvedValue({
        ...sampleWard,
        _count: { beds: 0 },
      });
      prisma.ward.delete.mockRejectedValue({ code: 'P2003' });

      await expect(service.remove(sampleWard.id)).rejects.toThrow(
        ConflictException,
      );
    });
  });
});
