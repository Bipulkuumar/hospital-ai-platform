import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Prisma } from '../generated/prisma/client.js';
import {
  AdmissionStatus,
  AllocationStatus,
  BedStatus,
} from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { BedAllocationsService } from './bed-allocations.service.js';

describe('BedAllocationsService', () => {
  let service: BedAllocationsService;

  const departmentId = '11111111-1111-4111-8111-111111111111';
  const otherDepartmentId = '22222222-2222-4222-8222-222222222222';
  const admissionId = '33333333-3333-4333-8333-333333333333';
  const otherAdmissionId = '44444444-4444-4444-8444-444444444444';
  const bedId = '55555555-5555-4555-8555-555555555555';
  const otherBedId = '66666666-6666-4666-8666-666666666666';
  const allocationId = '77777777-7777-4777-8777-777777777777';

  let txMock: {
    admission: {
      findUnique: ReturnType<typeof vi.fn>;
      updateMany: ReturnType<typeof vi.fn>;
    };
    bed: {
      findUnique: ReturnType<typeof vi.fn>;
      updateMany: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
    };
    bedAllocation: {
      findFirst: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      updateMany: ReturnType<typeof vi.fn>;
    };
  };

  let prisma: {
    $transaction: ReturnType<typeof vi.fn>;
    bedAllocation: {
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
    };
  };

  const baseAdmission = {
    id: admissionId,
    patientId: '88888888-8888-4888-8888-888888888888',
    departmentId,
    status: AdmissionStatus.CONFIRMED,
    updatedAt: new Date('2026-12-28T00:00:00.000Z'),
  };

  const baseBed = {
    id: bedId,
    bedNumber: 'CARD-101',
    bedType: 'ICU',
    status: BedStatus.AVAILABLE,
    wardId: '99999999-9999-4999-8999-999999999999',
    ward: { departmentId },
  };

  const baseAllocation = {
    id: allocationId,
    admissionId,
    bedId,
    allocatedAt: new Date('2026-12-28T01:00:00.000Z'),
    releasedAt: null,
    status: AllocationStatus.ACTIVE,
    createdAt: new Date('2026-12-28T01:00:00.000Z'),
  };

  beforeEach(async () => {
    txMock = {
      admission: {
        findUnique: vi.fn(),
        updateMany: vi.fn(),
      },
      bed: {
        findUnique: vi.fn(),
        updateMany: vi.fn(),
        update: vi.fn(),
      },
      bedAllocation: {
        findFirst: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        updateMany: vi.fn(),
      },
    };

    prisma = {
      $transaction: vi.fn(
        async (fn: (tx: typeof txMock) => Promise<unknown>) => fn(txMock),
      ),
      bedAllocation: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BedAllocationsService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<BedAllocationsService>(BedAllocationsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('allocate', () => {
    it.each([AdmissionStatus.CONFIRMED, AdmissionStatus.ADMITTED])(
      'allocates an available bed to a %s admission atomically in a Serializable transaction',
      async (eligibleStatus) => {
        txMock.admission.findUnique.mockResolvedValue({
          ...baseAdmission,
          status: eligibleStatus,
        });
        txMock.bed.findUnique.mockResolvedValue(baseBed);
        txMock.admission.updateMany.mockResolvedValue({ count: 1 });
        txMock.bedAllocation.findFirst.mockResolvedValue(null);
        txMock.bed.updateMany.mockResolvedValue({ count: 1 });
        txMock.bedAllocation.create.mockResolvedValue(baseAllocation);

        const result = await service.allocate({ admissionId, bedId });

        expect(prisma.$transaction).toHaveBeenCalledWith(
          expect.any(Function),
          { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
        );
        expect(txMock.admission.updateMany).toHaveBeenCalledWith({
          where: {
            id: admissionId,
            departmentId,
            status: {
              in: [AdmissionStatus.CONFIRMED, AdmissionStatus.ADMITTED],
            },
          },
          data: {
            updatedAt: expect.any(Date),
          },
        });
        expect(txMock.bed.updateMany).toHaveBeenCalledWith({
          where: {
            id: bedId,
            status: BedStatus.AVAILABLE,
          },
          data: {
            status: BedStatus.OCCUPIED,
          },
        });
        expect(txMock.bedAllocation.create).toHaveBeenCalledWith({
          data: {
            admissionId,
            bedId,
            status: AllocationStatus.ACTIVE,
          },
        });
        expect(result).toEqual(baseAllocation);
      },
    );

    it('throws NotFoundException (404) when admission does not exist', async () => {
      txMock.admission.findUnique.mockResolvedValue(null);

      await expect(service.allocate({ admissionId, bedId })).rejects.toThrow(
        NotFoundException,
      );
      expect(txMock.bed.updateMany).not.toHaveBeenCalled();
      expect(txMock.bedAllocation.create).not.toHaveBeenCalled();
    });

    it.each([
      AdmissionStatus.REQUESTED,
      AdmissionStatus.DISCHARGED,
      AdmissionStatus.CANCELLED,
    ])(
      'throws ConflictException (409) when admission status is %s',
      async (ineligibleStatus) => {
        txMock.admission.findUnique.mockResolvedValue({
          ...baseAdmission,
          status: ineligibleStatus,
        });

        await expect(service.allocate({ admissionId, bedId })).rejects.toThrow(
          ConflictException,
        );
        expect(txMock.bed.updateMany).not.toHaveBeenCalled();
        expect(txMock.bedAllocation.create).not.toHaveBeenCalled();
      },
    );

    it('throws NotFoundException (404) when bed does not exist', async () => {
      txMock.admission.findUnique.mockResolvedValue(baseAdmission);
      txMock.bed.findUnique.mockResolvedValue(null);

      await expect(service.allocate({ admissionId, bedId })).rejects.toThrow(
        NotFoundException,
      );
      expect(txMock.bed.updateMany).not.toHaveBeenCalled();
    });

    it('throws BadRequestException (400) when bed department differs from admission department', async () => {
      txMock.admission.findUnique.mockResolvedValue(baseAdmission);
      txMock.bed.findUnique.mockResolvedValue({
        ...baseBed,
        ward: { departmentId: otherDepartmentId },
      });

      await expect(service.allocate({ admissionId, bedId })).rejects.toThrow(
        BadRequestException,
      );
      expect(txMock.bed.updateMany).not.toHaveBeenCalled();
    });

    it.each([
      BedStatus.OCCUPIED,
      BedStatus.CLEANING,
      BedStatus.MAINTENANCE,
      BedStatus.BLOCKED,
    ])(
      'throws ConflictException (409) when bed status is %s',
      async (nonAvailableStatus) => {
        txMock.admission.findUnique.mockResolvedValue(baseAdmission);
        txMock.bed.findUnique.mockResolvedValue({
          ...baseBed,
          status: nonAvailableStatus,
        });

        await expect(
          service.allocate({ admissionId, bedId }),
        ).rejects.toThrow(ConflictException);
        expect(txMock.bed.updateMany).not.toHaveBeenCalled();
        expect(txMock.bedAllocation.create).not.toHaveBeenCalled();
      },
    );

    it('throws ConflictException (409) when admission already has an ACTIVE allocation', async () => {
      txMock.admission.findUnique.mockResolvedValue(baseAdmission);
      txMock.bed.findUnique.mockResolvedValue(baseBed);
      txMock.admission.updateMany.mockResolvedValue({ count: 1 });
      txMock.bedAllocation.findFirst.mockResolvedValueOnce(baseAllocation);

      await expect(service.allocate({ admissionId, bedId })).rejects.toThrow(
        ConflictException,
      );
      expect(txMock.bed.updateMany).not.toHaveBeenCalled();
      expect(txMock.bedAllocation.create).not.toHaveBeenCalled();
    });

    it('throws ConflictException (409) when bed already has an ACTIVE allocation', async () => {
      txMock.admission.findUnique.mockResolvedValue(baseAdmission);
      txMock.bed.findUnique.mockResolvedValue(baseBed);
      txMock.admission.updateMany.mockResolvedValue({ count: 1 });
      txMock.bedAllocation.findFirst
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(baseAllocation);

      await expect(service.allocate({ admissionId, bedId })).rejects.toThrow(
        ConflictException,
      );
      expect(txMock.bed.updateMany).not.toHaveBeenCalled();
      expect(txMock.bedAllocation.create).not.toHaveBeenCalled();
    });

    it('fails with ConflictException (409) if admission department no longer matches bed department at conditional lock', async () => {
      txMock.admission.findUnique.mockResolvedValue(baseAdmission);
      txMock.bed.findUnique.mockResolvedValue(baseBed);
      txMock.admission.updateMany.mockResolvedValue({ count: 0 });

      await expect(service.allocate({ admissionId, bedId })).rejects.toThrow(
        ConflictException,
      );
      expect(txMock.bed.updateMany).not.toHaveBeenCalled();
      expect(txMock.bedAllocation.create).not.toHaveBeenCalled();
    });

    it('prevents concurrent double allocation of the same bed when conditional updateMany matches 0 rows', async () => {
      txMock.admission.findUnique.mockResolvedValue(baseAdmission);
      txMock.bed.findUnique.mockResolvedValue(baseBed);
      txMock.admission.updateMany.mockResolvedValue({ count: 1 });
      txMock.bedAllocation.findFirst.mockResolvedValue(null);
      txMock.bed.updateMany.mockResolvedValue({ count: 0 });

      await expect(service.allocate({ admissionId, bedId })).rejects.toThrow(
        ConflictException,
      );
      expect(txMock.bedAllocation.create).not.toHaveBeenCalled();
    });

    it('maps Prisma P2034 serialization conflict to ConflictException (409)', async () => {
      prisma.$transaction.mockRejectedValue({ code: 'P2034' });

      await expect(service.allocate({ admissionId, bedId })).rejects.toThrow(
        ConflictException,
      );
    });

    it('maps Prisma P2002 unique constraint violations for bedId and admissionId to ConflictException (409) and rolls back bed status', async () => {
      let committedBedStatus: BedStatus = BedStatus.AVAILABLE;

      const setupRollbackMock = (p2002Error: {
        code: string;
        meta?: { target: string[] | string };
      }) => {
        committedBedStatus = BedStatus.AVAILABLE;
        prisma.$transaction.mockImplementation(
          async (fn: (tx: typeof txMock) => Promise<unknown>) => {
            let stagedBedStatus = committedBedStatus;

            const localTx = {
              admission: {
                findUnique: vi.fn().mockResolvedValue(baseAdmission),
                updateMany: vi.fn().mockResolvedValue({ count: 1 }),
              },
              bed: {
                findUnique: vi.fn(async () => ({
                  ...baseBed,
                  status: stagedBedStatus,
                })),
                updateMany: vi.fn(
                  async ({ data }: { data: { status: BedStatus } }) => {
                    stagedBedStatus = data.status;
                    return { count: 1 };
                  },
                ),
                update: vi.fn(),
              },
              bedAllocation: {
                findFirst: vi.fn().mockResolvedValue(null),
                findUnique: vi.fn(),
                create: vi.fn().mockRejectedValue(p2002Error),
                updateMany: vi.fn(),
              },
            };

            const result = await fn(localTx as unknown as typeof txMock);
            committedBedStatus = stagedBedStatus;
            return result;
          },
        );
      };

      setupRollbackMock({
        code: 'P2002',
        meta: { target: 'BedAllocation_bedId_active_unique' },
      });
      await expect(service.allocate({ admissionId, bedId })).rejects.toThrow(
        new ConflictException('Bed already has an active allocation'),
      );
      expect(committedBedStatus).toBe(BedStatus.AVAILABLE);

      setupRollbackMock({
        code: 'P2002',
        meta: { target: 'BedAllocation_admissionId_active_unique' },
      });
      await expect(service.allocate({ admissionId, bedId })).rejects.toThrow(
        new ConflictException('Admission already has an active allocation'),
      );
      expect(committedBedStatus).toBe(BedStatus.AVAILABLE);

      prisma.$transaction.mockRejectedValueOnce({ code: 'P2002' });
      await expect(service.allocate({ admissionId, bedId })).rejects.toThrow(
        new ConflictException(
          'Active bed allocation already exists for this bed or admission',
        ),
      );
    });

    it('rethrows unrelated database errors without converting them to 409', async () => {
      prisma.$transaction.mockRejectedValueOnce(new Error('DB connection lost'));

      await expect(service.allocate({ admissionId, bedId })).rejects.toThrow(
        'DB connection lost',
      );
    });

    it('serializes concurrent allocation attempts for the same bed and same admission so only one succeeds', async () => {
      let committedBedStatus: BedStatus = BedStatus.AVAILABLE;
      let committedOtherBedStatus: BedStatus = BedStatus.AVAILABLE;
      const committedAllocations: Array<{
        id: string;
        admissionId: string;
        bedId: string;
        status: AllocationStatus;
      }> = [];

      let txQueue = Promise.resolve();

      prisma.$transaction.mockImplementation(
        async (fn: (tx: typeof txMock) => Promise<unknown>) => {
          const run = txQueue.then(async () => {
            let stagedBedStatus = committedBedStatus;
            let stagedOtherBedStatus = committedOtherBedStatus;
            const stagedAllocations = [...committedAllocations];

            const localTx = {
              admission: {
                findUnique: vi.fn(async ({ where }: { where: { id: string } }) =>
                  where.id === admissionId
                    ? baseAdmission
                    : where.id === otherAdmissionId
                      ? { ...baseAdmission, id: otherAdmissionId }
                      : null,
                ),
                updateMany: vi.fn(async () => ({ count: 1 })),
              },
              bed: {
                findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
                  if (where.id === bedId) {
                    return { ...baseBed, status: stagedBedStatus };
                  }
                  if (where.id === otherBedId) {
                    return {
                      ...baseBed,
                      id: otherBedId,
                      bedNumber: 'CARD-102',
                      status: stagedOtherBedStatus,
                    };
                  }
                  return null;
                }),
                updateMany: vi.fn(
                  async ({
                    where,
                    data,
                  }: {
                    where: { id: string; status: BedStatus };
                    data: { status: BedStatus };
                  }) => {
                    if (
                      where.id === bedId &&
                      stagedBedStatus === where.status
                    ) {
                      stagedBedStatus = data.status;
                      return { count: 1 };
                    }
                    if (
                      where.id === otherBedId &&
                      stagedOtherBedStatus === where.status
                    ) {
                      stagedOtherBedStatus = data.status;
                      return { count: 1 };
                    }
                    return { count: 0 };
                  },
                ),
                update: vi.fn(),
              },
              bedAllocation: {
                findFirst: vi.fn(
                  async ({
                    where,
                  }: {
                    where: {
                      admissionId?: string;
                      bedId?: string;
                      status: AllocationStatus;
                    };
                  }) =>
                    stagedAllocations.find(
                      (a) =>
                        a.status === where.status &&
                        (where.admissionId
                          ? a.admissionId === where.admissionId
                          : true) &&
                        (where.bedId ? a.bedId === where.bedId : true),
                    ) ?? null,
                ),
                findUnique: vi.fn(),
                create: vi.fn(
                  async ({
                    data,
                  }: {
                    data: {
                      admissionId: string;
                      bedId: string;
                      status: AllocationStatus;
                    };
                  }) => {
                    const created = {
                      id: `alloc-${stagedAllocations.length + 1}`,
                      ...data,
                    };
                    stagedAllocations.push(created);
                    return created;
                  },
                ),
                updateMany: vi.fn(),
              },
            };

            const result = await fn(localTx as unknown as typeof txMock);
            committedBedStatus = stagedBedStatus;
            committedOtherBedStatus = stagedOtherBedStatus;
            committedAllocations.splice(
              0,
              committedAllocations.length,
              ...stagedAllocations,
            );
            return result;
          });

          txQueue = run.then(
            () => undefined,
            () => undefined,
          );
          return run;
        },
      );

      // Two concurrent requests for the same bed from two eligible admissions
      const sameBedResults = await Promise.allSettled([
        service.allocate({ admissionId, bedId }),
        service.allocate({ admissionId: otherAdmissionId, bedId }),
      ]);

      const fulfilledSameBed = sameBedResults.filter(
        (r) => r.status === 'fulfilled',
      );
      const rejectedSameBed = sameBedResults.filter(
        (r) => r.status === 'rejected',
      );
      expect(fulfilledSameBed).toHaveLength(1);
      expect(rejectedSameBed).toHaveLength(1);
      expect((rejectedSameBed[0] as PromiseRejectedResult).reason).toBeInstanceOf(
        ConflictException,
      );
      expect(committedBedStatus).toBe(BedStatus.OCCUPIED);

      // Concurrent request attempting to allocate a second bed to the already-allocated admission
      await expect(
        service.allocate({ admissionId, bedId: otherBedId }),
      ).rejects.toThrow(ConflictException);
      expect(committedOtherBedStatus).toBe(BedStatus.AVAILABLE);
      expect(committedAllocations).toHaveLength(1);
    });

    it('rolls back bed status update when allocation insert fails inside transaction', async () => {
      let committedBedStatus: BedStatus = BedStatus.AVAILABLE;

      prisma.$transaction.mockImplementation(
        async (fn: (tx: typeof txMock) => Promise<unknown>) => {
          let stagedBedStatus = committedBedStatus;

          const localTx = {
            admission: {
              findUnique: vi.fn().mockResolvedValue(baseAdmission),
              updateMany: vi.fn().mockResolvedValue({ count: 1 }),
            },
            bed: {
              findUnique: vi.fn(async () => ({
                ...baseBed,
                status: stagedBedStatus,
              })),
              updateMany: vi.fn(
                async ({ data }: { data: { status: BedStatus } }) => {
                  stagedBedStatus = data.status;
                  return { count: 1 };
                },
              ),
              update: vi.fn(),
            },
            bedAllocation: {
              findFirst: vi.fn().mockResolvedValue(null),
              findUnique: vi.fn(),
              create: vi
                .fn()
                .mockRejectedValue(new Error('Simulated insert failure')),
              updateMany: vi.fn(),
            },
          };

          const result = await fn(localTx as unknown as typeof txMock);
          committedBedStatus = stagedBedStatus;
          return result;
        },
      );

      await expect(service.allocate({ admissionId, bedId })).rejects.toThrow(
        'Simulated insert failure',
      );
      expect(committedBedStatus).toBe(BedStatus.AVAILABLE);
    });
  });

  describe('findAll', () => {
    it('returns all allocations including historical records ordered by allocatedAt desc', async () => {
      const historical = {
        ...baseAllocation,
        status: AllocationStatus.RELEASED,
        releasedAt: new Date('2026-12-29T00:00:00.000Z'),
      };
      prisma.bedAllocation.findMany.mockResolvedValue([
        baseAllocation,
        historical,
      ]);

      const result = await service.findAll();

      expect(prisma.bedAllocation.findMany).toHaveBeenCalledWith({
        orderBy: { allocatedAt: 'desc' },
      });
      expect(result).toEqual([baseAllocation, historical]);
    });
  });

  describe('findOne', () => {
    it('returns allocation details when found', async () => {
      prisma.bedAllocation.findUnique.mockResolvedValue(baseAllocation);

      const result = await service.findOne(allocationId);

      expect(prisma.bedAllocation.findUnique).toHaveBeenCalledWith({
        where: { id: allocationId },
      });
      expect(result).toEqual(baseAllocation);
    });

    it('throws NotFoundException (404) when allocation does not exist', async () => {
      prisma.bedAllocation.findUnique.mockResolvedValue(null);

      await expect(service.findOne(allocationId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('release', () => {
    it('releases an ACTIVE allocation and sets bed status back to AVAILABLE', async () => {
      const releasedAllocation = {
        ...baseAllocation,
        status: AllocationStatus.RELEASED,
        releasedAt: new Date('2026-12-29T02:00:00.000Z'),
      };
      txMock.bedAllocation.findUnique
        .mockResolvedValueOnce(baseAllocation)
        .mockResolvedValueOnce(releasedAllocation);
      txMock.bedAllocation.updateMany.mockResolvedValue({ count: 1 });
      txMock.bed.updateMany.mockResolvedValue({ count: 1 });

      const result = await service.release(allocationId);

      expect(txMock.bedAllocation.updateMany).toHaveBeenCalledWith({
        where: {
          id: allocationId,
          status: AllocationStatus.ACTIVE,
        },
        data: {
          status: AllocationStatus.RELEASED,
          releasedAt: expect.any(Date),
        },
      });
      expect(txMock.bed.updateMany).toHaveBeenCalledWith({
        where: {
          id: bedId,
          status: BedStatus.OCCUPIED,
        },
        data: { status: BedStatus.AVAILABLE },
      });
      expect(result).toEqual(releasedAllocation);
    });

    it.each([BedStatus.MAINTENANCE, BedStatus.BLOCKED])(
      'does not overwrite %s bed status and rolls back allocation release to avoid partial commit',
      async (protectedStatus) => {
        let committedAllocationStatus: AllocationStatus =
          AllocationStatus.ACTIVE;
        let committedBedStatus: BedStatus = protectedStatus;

        prisma.$transaction.mockImplementation(
          async (fn: (tx: typeof txMock) => Promise<unknown>) => {
            let stagedAllocationStatus = committedAllocationStatus;
            let stagedBedStatus = committedBedStatus;

            const localTx = {
              admission: txMock.admission,
              bed: {
                findUnique: vi.fn(async () => ({
                  ...baseBed,
                  status: stagedBedStatus,
                })),
                updateMany: vi.fn(
                  async ({
                    where,
                    data,
                  }: {
                    where: { id: string; status: BedStatus };
                    data: { status: BedStatus };
                  }) => {
                    if (stagedBedStatus === where.status) {
                      stagedBedStatus = data.status;
                      return { count: 1 };
                    }
                    return { count: 0 };
                  },
                ),
                update: vi.fn(),
              },
              bedAllocation: {
                findFirst: vi.fn(),
                findUnique: vi.fn(async () => ({
                  ...baseAllocation,
                  status: stagedAllocationStatus,
                })),
                create: vi.fn(),
                updateMany: vi.fn(
                  async ({ data }: { data: { status: AllocationStatus } }) => {
                    stagedAllocationStatus = data.status;
                    return { count: 1 };
                  },
                ),
              },
            };

            const result = await fn(localTx as unknown as typeof txMock);
            committedAllocationStatus = stagedAllocationStatus;
            committedBedStatus = stagedBedStatus;
            return result;
          },
        );

        await expect(service.release(allocationId)).rejects.toThrow(
          ConflictException,
        );
        expect(committedBedStatus).toBe(protectedStatus);
        expect(committedAllocationStatus).toBe(AllocationStatus.ACTIVE);
      },
    );

    it('throws NotFoundException (404) when allocation does not exist', async () => {
      txMock.bedAllocation.findUnique.mockResolvedValue(null);

      await expect(service.release(allocationId)).rejects.toThrow(
        NotFoundException,
      );
      expect(txMock.bedAllocation.updateMany).not.toHaveBeenCalled();
      expect(txMock.bed.update).not.toHaveBeenCalled();
    });

    it.each([AllocationStatus.RELEASED, AllocationStatus.CANCELLED])(
      'throws ConflictException (409) when releasing an already %s allocation',
      async (nonActiveStatus) => {
        txMock.bedAllocation.findUnique.mockResolvedValue({
          ...baseAllocation,
          status: nonActiveStatus,
        });

        await expect(service.release(allocationId)).rejects.toThrow(
          ConflictException,
        );
        expect(txMock.bedAllocation.updateMany).not.toHaveBeenCalled();
        expect(txMock.bed.update).not.toHaveBeenCalled();
      },
    );

    it('throws ConflictException (409) if allocation was concurrently released', async () => {
      txMock.bedAllocation.findUnique.mockResolvedValue(baseAllocation);
      txMock.bedAllocation.updateMany.mockResolvedValue({ count: 0 });

      await expect(service.release(allocationId)).rejects.toThrow(
        ConflictException,
      );
      expect(txMock.bed.update).not.toHaveBeenCalled();
    });

    it('rolls back allocation release when bed update fails inside transaction', async () => {
      let committedStatus: AllocationStatus = AllocationStatus.ACTIVE;

      prisma.$transaction.mockImplementation(
        async (fn: (tx: typeof txMock) => Promise<unknown>) => {
          let stagedStatus = committedStatus;

          const localTx = {
            admission: txMock.admission,
            bed: {
              findUnique: vi.fn(),
              updateMany: vi
                .fn()
                .mockRejectedValue(new Error('Simulated bed update failure')),
              update: vi.fn(),
            },
            bedAllocation: {
              findFirst: vi.fn(),
              findUnique: vi.fn().mockResolvedValue({
                ...baseAllocation,
                status: stagedStatus,
              }),
              create: vi.fn(),
              updateMany: vi.fn(
                async ({ data }: { data: { status: AllocationStatus } }) => {
                  stagedStatus = data.status;
                  return { count: 1 };
                },
              ),
            },
          };

          const result = await fn(localTx as unknown as typeof txMock);
          committedStatus = stagedStatus;
          return result;
        },
      );

      await expect(service.release(allocationId)).rejects.toThrow(
        'Simulated bed update failure',
      );
      expect(committedStatus).toBe(AllocationStatus.ACTIVE);
    });
  });
});
