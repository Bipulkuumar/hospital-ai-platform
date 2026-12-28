import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Prisma } from '../generated/prisma/client.js';
import { AllocationStatus, BedStatus } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { BedsService } from './beds.service.js';

describe('BedsService', () => {
  let service: BedsService;
  let txMock: {
    ward: {
      findUnique: ReturnType<typeof vi.fn>;
    };
    bed: {
      findUnique: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
    };
    bedAllocation: {
      findFirst: ReturnType<typeof vi.fn>;
    };
  };
  let prisma: {
    $transaction: ReturnType<typeof vi.fn>;
    ward: {
      findUnique: ReturnType<typeof vi.fn>;
    };
    bed: {
      create: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
  };

  const sampleWardId = '11111111-1111-4111-8111-111111111111';
  const otherWardId = '22222222-2222-4222-8222-222222222222';
  const sampleAllocationId = '33333333-3333-4333-8333-333333333333';
  const sampleBed = {
    id: '44444444-4444-4444-8444-444444444444',
    bedNumber: 'ICU-101',
    bedType: 'ICU',
    status: BedStatus.AVAILABLE,
    wardId: sampleWardId,
    createdAt: new Date('2026-12-28T00:00:00.000Z'),
    updatedAt: new Date('2026-12-28T00:00:00.000Z'),
  };

  beforeEach(async () => {
    txMock = {
      ward: {
        findUnique: vi.fn(),
      },
      bed: {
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
      ward: {
        findUnique: vi.fn(),
      },
      bed: {
        create: vi.fn(),
        findMany: vi.fn(),
        findUnique: vi.fn(),
        delete: vi.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BedsService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<BedsService>(BedsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('creates a bed when ward exists and defaults status via Prisma schema', async () => {
      prisma.ward.findUnique.mockResolvedValue({
        id: sampleWardId,
        name: 'ICU-A',
      });
      prisma.bed.create.mockResolvedValue(sampleBed);

      const result = await service.create({
        bedNumber: 'ICU-101',
        bedType: 'ICU',
        wardId: sampleWardId,
      });

      expect(prisma.ward.findUnique).toHaveBeenCalledWith({
        where: { id: sampleWardId },
      });
      expect(prisma.bed.create).toHaveBeenCalledWith({
        data: {
          bedNumber: 'ICU-101',
          bedType: 'ICU',
          wardId: sampleWardId,
          status: undefined,
        },
      });
      expect(result).toEqual(sampleBed);
    });

    it('creates a bed with an explicit valid BedStatus', async () => {
      const maintenanceBed = { ...sampleBed, status: BedStatus.MAINTENANCE };
      prisma.ward.findUnique.mockResolvedValue({
        id: sampleWardId,
        name: 'ICU-A',
      });
      prisma.bed.create.mockResolvedValue(maintenanceBed);

      const result = await service.create({
        bedNumber: 'ICU-101',
        bedType: 'ICU',
        wardId: sampleWardId,
        status: BedStatus.MAINTENANCE,
      });

      expect(prisma.bed.create).toHaveBeenCalledWith({
        data: {
          bedNumber: 'ICU-101',
          bedType: 'ICU',
          wardId: sampleWardId,
          status: BedStatus.MAINTENANCE,
        },
      });
      expect(result).toEqual(maintenanceBed);
    });

    it('throws NotFoundException (404) when ward does not exist', async () => {
      prisma.ward.findUnique.mockResolvedValue(null);

      await expect(
        service.create({
          bedNumber: 'ICU-101',
          bedType: 'ICU',
          wardId: sampleWardId,
        }),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.bed.create).not.toHaveBeenCalled();
    });

    it('throws ConflictException (409) when bed number already exists', async () => {
      prisma.ward.findUnique.mockResolvedValue({
        id: sampleWardId,
        name: 'ICU-A',
      });
      prisma.bed.create.mockRejectedValue({ code: 'P2002' });

      await expect(
        service.create({
          bedNumber: 'ICU-101',
          bedType: 'ICU',
          wardId: sampleWardId,
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('throws NotFoundException (404) if ward is deleted concurrently (P2003)', async () => {
      prisma.ward.findUnique.mockResolvedValue({
        id: sampleWardId,
        name: 'ICU-A',
      });
      prisma.bed.create.mockRejectedValue({ code: 'P2003' });

      await expect(
        service.create({
          bedNumber: 'ICU-101',
          bedType: 'ICU',
          wardId: sampleWardId,
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('rethrows unexpected database errors', async () => {
      prisma.ward.findUnique.mockResolvedValue({
        id: sampleWardId,
        name: 'ICU-A',
      });
      prisma.bed.create.mockRejectedValue(new Error('DB connection lost'));

      await expect(
        service.create({
          bedNumber: 'ICU-101',
          bedType: 'ICU',
          wardId: sampleWardId,
        }),
      ).rejects.toThrow('DB connection lost');
    });
  });

  describe('findAll', () => {
    it('returns beds ordered by bedNumber ascending', async () => {
      prisma.bed.findMany.mockResolvedValue([sampleBed]);

      const result = await service.findAll();

      expect(prisma.bed.findMany).toHaveBeenCalledWith({
        orderBy: { bedNumber: 'asc' },
      });
      expect(result).toEqual([sampleBed]);
    });
  });

  describe('findOne', () => {
    it('returns a bed when found', async () => {
      prisma.bed.findUnique.mockResolvedValue(sampleBed);

      const result = await service.findOne(sampleBed.id);

      expect(prisma.bed.findUnique).toHaveBeenCalledWith({
        where: { id: sampleBed.id },
      });
      expect(result).toEqual(sampleBed);
    });

    it('throws NotFoundException (404) when bed does not exist', async () => {
      prisma.bed.findUnique.mockResolvedValue(null);

      await expect(service.findOne(sampleBed.id)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('throws BadRequestException (400) when body is empty', async () => {
      await expect(service.update(sampleBed.id, {})).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('throws NotFoundException (404) when bed does not exist', async () => {
      txMock.bed.findUnique.mockResolvedValue(null);

      await expect(
        service.update(sampleBed.id, { status: BedStatus.CLEANING }),
      ).rejects.toThrow(NotFoundException);
      expect(txMock.bed.update).not.toHaveBeenCalled();
    });

    it('throws NotFoundException (404) when target wardId does not exist', async () => {
      txMock.bed.findUnique.mockResolvedValue(sampleBed);
      txMock.bedAllocation.findFirst.mockResolvedValue(null);
      txMock.ward.findUnique.mockResolvedValue(null);

      await expect(
        service.update(sampleBed.id, { wardId: otherWardId }),
      ).rejects.toThrow(NotFoundException);
      expect(txMock.bed.update).not.toHaveBeenCalled();
    });

    it('updates bed fields without querying ward when wardId is omitted and no active allocation exists', async () => {
      const updated = {
        ...sampleBed,
        bedType: 'STEP_DOWN',
        status: BedStatus.CLEANING,
      };
      txMock.bed.findUnique.mockResolvedValue(sampleBed);
      txMock.bedAllocation.findFirst.mockResolvedValue(null);
      txMock.bed.update.mockResolvedValue(updated);

      const result = await service.update(sampleBed.id, {
        bedType: 'STEP_DOWN',
        status: BedStatus.CLEANING,
      });

      expect(prisma.$transaction).toHaveBeenCalledWith(
        expect.any(Function),
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
      expect(txMock.ward.findUnique).not.toHaveBeenCalled();
      expect(txMock.bed.update).toHaveBeenCalledWith({
        where: { id: sampleBed.id },
        data: {
          bedNumber: undefined,
          bedType: 'STEP_DOWN',
          wardId: undefined,
          status: BedStatus.CLEANING,
        },
      });
      expect(result).toEqual(updated);
    });

    it('rejects changing status of an allocated bed to AVAILABLE (or any non-OCCUPIED status) with 409', async () => {
      txMock.bed.findUnique.mockResolvedValue({
        ...sampleBed,
        status: BedStatus.OCCUPIED,
      });
      txMock.bedAllocation.findFirst.mockResolvedValue({
        id: sampleAllocationId,
        bedId: sampleBed.id,
        status: AllocationStatus.ACTIVE,
      });

      await expect(
        service.update(sampleBed.id, { status: BedStatus.AVAILABLE }),
      ).rejects.toThrow(ConflictException);
      expect(txMock.bed.update).not.toHaveBeenCalled();
    });

    it('rejects changing wardId of an allocated bed with 409', async () => {
      txMock.bed.findUnique.mockResolvedValue({
        ...sampleBed,
        status: BedStatus.OCCUPIED,
      });
      txMock.bedAllocation.findFirst.mockResolvedValue({
        id: sampleAllocationId,
        bedId: sampleBed.id,
        status: AllocationStatus.ACTIVE,
      });

      await expect(
        service.update(sampleBed.id, { wardId: otherWardId }),
      ).rejects.toThrow(ConflictException);
      expect(txMock.bed.update).not.toHaveBeenCalled();
    });

    it('allows updating unrelated bed fields (bedNumber, bedType) while allocated', async () => {
      const allocatedBed = { ...sampleBed, status: BedStatus.OCCUPIED };
      const updated = {
        ...allocatedBed,
        bedNumber: 'ICU-101A',
        bedType: 'STEP_DOWN',
      };
      txMock.bed.findUnique.mockResolvedValue(allocatedBed);
      txMock.bed.update.mockResolvedValue(updated);

      const result = await service.update(sampleBed.id, {
        bedNumber: 'ICU-101A',
        bedType: 'STEP_DOWN',
      });

      expect(txMock.bedAllocation.findFirst).not.toHaveBeenCalled();
      expect(txMock.bed.update).toHaveBeenCalledWith({
        where: { id: sampleBed.id },
        data: {
          bedNumber: 'ICU-101A',
          bedType: 'STEP_DOWN',
          wardId: undefined,
          status: undefined,
        },
      });
      expect(result).toEqual(updated);
    });

    it('updates wardId when target ward exists and no active allocation exists', async () => {
      const updated = { ...sampleBed, wardId: otherWardId };
      txMock.bed.findUnique.mockResolvedValue(sampleBed);
      txMock.bedAllocation.findFirst.mockResolvedValue(null);
      txMock.ward.findUnique.mockResolvedValue({
        id: otherWardId,
        name: 'General-B',
      });
      txMock.bed.update.mockResolvedValue(updated);

      const result = await service.update(sampleBed.id, {
        wardId: otherWardId,
      });

      expect(txMock.ward.findUnique).toHaveBeenCalledWith({
        where: { id: otherWardId },
      });
      expect(txMock.bed.update).toHaveBeenCalledWith({
        where: { id: sampleBed.id },
        data: {
          bedNumber: undefined,
          bedType: undefined,
          wardId: otherWardId,
          status: undefined,
        },
      });
      expect(result).toEqual(updated);
    });

    it('throws ConflictException (409) when updated bedNumber duplicates another bed', async () => {
      txMock.bed.findUnique.mockResolvedValue(sampleBed);
      txMock.bed.update.mockRejectedValue({ code: 'P2002' });

      await expect(
        service.update(sampleBed.id, { bedNumber: 'ICU-102' }),
      ).rejects.toThrow(ConflictException);
    });

    it('throws NotFoundException (404) if bed disappears concurrently (P2025)', async () => {
      txMock.bed.findUnique.mockResolvedValue(sampleBed);
      txMock.bedAllocation.findFirst.mockResolvedValue(null);
      txMock.bed.update.mockRejectedValue({ code: 'P2025' });

      await expect(
        service.update(sampleBed.id, { status: BedStatus.MAINTENANCE }),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException (404) if target ward disappears concurrently (P2003)', async () => {
      txMock.bed.findUnique.mockResolvedValue(sampleBed);
      txMock.bedAllocation.findFirst.mockResolvedValue(null);
      txMock.ward.findUnique.mockResolvedValue({
        id: otherWardId,
        name: 'General-B',
      });
      txMock.bed.update.mockRejectedValue({ code: 'P2003' });

      await expect(
        service.update(sampleBed.id, { wardId: otherWardId }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('deletes a non-occupied bed with no active allocations', async () => {
      prisma.bed.findUnique.mockResolvedValue({
        ...sampleBed,
        _count: { allocations: 0 },
      });
      prisma.bed.delete.mockResolvedValue(sampleBed);

      const result = await service.remove(sampleBed.id);

      expect(prisma.bed.findUnique).toHaveBeenCalledWith({
        where: { id: sampleBed.id },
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
      expect(prisma.bed.delete).toHaveBeenCalledWith({
        where: { id: sampleBed.id },
      });
      expect(result).toEqual({
        message: 'Bed "ICU-101" deleted successfully',
        id: sampleBed.id,
      });
    });

    it('throws NotFoundException (404) when bed does not exist', async () => {
      prisma.bed.findUnique.mockResolvedValue(null);

      await expect(service.remove(sampleBed.id)).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.bed.delete).not.toHaveBeenCalled();
    });

    it('throws ConflictException (409) when bed status is OCCUPIED', async () => {
      prisma.bed.findUnique.mockResolvedValue({
        ...sampleBed,
        status: BedStatus.OCCUPIED,
        _count: { allocations: 0 },
      });

      await expect(service.remove(sampleBed.id)).rejects.toThrow(
        ConflictException,
      );
      expect(prisma.bed.delete).not.toHaveBeenCalled();
    });

    it('throws ConflictException (409) when active allocations exist', async () => {
      prisma.bed.findUnique.mockResolvedValue({
        ...sampleBed,
        status: BedStatus.AVAILABLE,
        _count: { allocations: 1 },
      });

      await expect(service.remove(sampleBed.id)).rejects.toThrow(
        ConflictException,
      );
      expect(prisma.bed.delete).not.toHaveBeenCalled();
    });

    it('throws ConflictException (409) on foreign key constraint (P2003) from dependent allocation history', async () => {
      prisma.bed.findUnique.mockResolvedValue({
        ...sampleBed,
        _count: { allocations: 0 },
      });
      prisma.bed.delete.mockRejectedValue({ code: 'P2003' });

      await expect(service.remove(sampleBed.id)).rejects.toThrow(
        ConflictException,
      );
    });

    it('throws NotFoundException (404) if bed disappears concurrently (P2025)', async () => {
      prisma.bed.findUnique.mockResolvedValue({
        ...sampleBed,
        _count: { allocations: 0 },
      });
      prisma.bed.delete.mockRejectedValue({ code: 'P2025' });

      await expect(service.remove(sampleBed.id)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
