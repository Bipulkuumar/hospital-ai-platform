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
  AdmissionType,
  AllocationStatus,
  BedStatus,
} from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AdmissionsService } from './admissions.service.js';

describe('AdmissionsService', () => {
  let service: AdmissionsService;
  let txMock: {
    department: {
      findUnique: ReturnType<typeof vi.fn>;
    };
    admission: {
      findUnique: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
    };
    bedAllocation: {
      findFirst: ReturnType<typeof vi.fn>;
      updateMany: ReturnType<typeof vi.fn>;
    };
    bed: {
      updateMany: ReturnType<typeof vi.fn>;
    };
  };
  let prisma: {
    $transaction: ReturnType<typeof vi.fn>;
    patient: {
      findUnique: ReturnType<typeof vi.fn>;
    };
    department: {
      findUnique: ReturnType<typeof vi.fn>;
    };
    admission: {
      findFirst: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
    };
  };

  const samplePatientId = '11111111-1111-4111-8111-111111111111';
  const sampleDepartmentId = '22222222-2222-4222-8222-222222222222';
  const otherDepartmentId = '33333333-3333-4333-8333-333333333333';
  const sampleAllocationId = '44444444-4444-4444-8444-444444444444';
  const sampleBedId = '66666666-6666-4666-8666-666666666666';
  const sampleAdmission = {
    id: '55555555-5555-4555-8555-555555555555',
    patientId: samplePatientId,
    departmentId: sampleDepartmentId,
    admissionDate: new Date('2026-12-28T10:00:00.000Z'),
    admissionType: AdmissionType.EMERGENCY,
    status: AdmissionStatus.REQUESTED,
    dischargeDate: null,
    createdAt: new Date('2026-12-28T10:00:00.000Z'),
    updatedAt: new Date('2026-12-28T10:00:00.000Z'),
  };

  beforeEach(async () => {
    txMock = {
      department: {
        findUnique: vi.fn(),
      },
      admission: {
        findUnique: vi.fn(),
        update: vi.fn(),
      },
      bedAllocation: {
        findFirst: vi.fn(),
        updateMany: vi.fn(),
      },
      bed: {
        updateMany: vi.fn(),
      },
    };

    prisma = {
      $transaction: vi.fn(
        async (fn: (tx: typeof txMock) => Promise<unknown>) => fn(txMock),
      ),
      patient: {
        findUnique: vi.fn(),
      },
      department: {
        findUnique: vi.fn(),
      },
      admission: {
        findFirst: vi.fn(),
        create: vi.fn(),
        findMany: vi.fn(),
        findUnique: vi.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdmissionsService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<AdmissionsService>(AdmissionsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('creates an admission request defaulting to REQUESTED via Prisma schema', async () => {
      prisma.patient.findUnique.mockResolvedValue({ id: samplePatientId });
      prisma.department.findUnique.mockResolvedValue({
        id: sampleDepartmentId,
      });
      prisma.admission.findFirst.mockResolvedValue(null);
      prisma.admission.create.mockResolvedValue(sampleAdmission);

      const result = await service.create({
        patientId: samplePatientId,
        departmentId: sampleDepartmentId,
        admissionType: AdmissionType.EMERGENCY,
      });

      expect(prisma.admission.findFirst).toHaveBeenCalledWith({
        where: {
          patientId: samplePatientId,
          status: {
            in: [
              AdmissionStatus.REQUESTED,
              AdmissionStatus.CONFIRMED,
              AdmissionStatus.ADMITTED,
            ],
          },
        },
      });
      expect(prisma.admission.create).toHaveBeenCalledWith({
        data: {
          patientId: samplePatientId,
          departmentId: sampleDepartmentId,
          admissionType: AdmissionType.EMERGENCY,
          admissionDate: undefined,
        },
      });
      expect(result).toEqual(sampleAdmission);
    });

    it('passes parsed admissionDate when provided', async () => {
      prisma.patient.findUnique.mockResolvedValue({ id: samplePatientId });
      prisma.department.findUnique.mockResolvedValue({
        id: sampleDepartmentId,
      });
      prisma.admission.findFirst.mockResolvedValue(null);
      prisma.admission.create.mockResolvedValue(sampleAdmission);

      await service.create({
        patientId: samplePatientId,
        departmentId: sampleDepartmentId,
        admissionType: AdmissionType.ELECTIVE,
        admissionDate: '2026-12-29T09:00:00.000Z',
      });

      expect(prisma.admission.create).toHaveBeenCalledWith({
        data: {
          patientId: samplePatientId,
          departmentId: sampleDepartmentId,
          admissionType: AdmissionType.ELECTIVE,
          admissionDate: new Date('2026-12-29T09:00:00.000Z'),
        },
      });
    });

    it('throws NotFoundException (404) when patient does not exist', async () => {
      prisma.patient.findUnique.mockResolvedValue(null);

      await expect(
        service.create({
          patientId: samplePatientId,
          departmentId: sampleDepartmentId,
          admissionType: AdmissionType.EMERGENCY,
        }),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.admission.create).not.toHaveBeenCalled();
    });

    it('throws NotFoundException (404) when department does not exist', async () => {
      prisma.patient.findUnique.mockResolvedValue({ id: samplePatientId });
      prisma.department.findUnique.mockResolvedValue(null);

      await expect(
        service.create({
          patientId: samplePatientId,
          departmentId: sampleDepartmentId,
          admissionType: AdmissionType.EMERGENCY,
        }),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.admission.create).not.toHaveBeenCalled();
    });

    it('throws ConflictException (409) when patient already has an active admission', async () => {
      prisma.patient.findUnique.mockResolvedValue({ id: samplePatientId });
      prisma.department.findUnique.mockResolvedValue({
        id: sampleDepartmentId,
      });
      prisma.admission.findFirst.mockResolvedValue({
        ...sampleAdmission,
        status: AdmissionStatus.ADMITTED,
      });

      await expect(
        service.create({
          patientId: samplePatientId,
          departmentId: sampleDepartmentId,
          admissionType: AdmissionType.TRANSFER,
        }),
      ).rejects.toThrow(ConflictException);
      expect(prisma.admission.create).not.toHaveBeenCalled();
    });

    it('throws NotFoundException (404) on concurrent P2003 foreign key error', async () => {
      prisma.patient.findUnique.mockResolvedValue({ id: samplePatientId });
      prisma.department.findUnique.mockResolvedValue({
        id: sampleDepartmentId,
      });
      prisma.admission.findFirst.mockResolvedValue(null);
      prisma.admission.create.mockRejectedValue({ code: 'P2003' });

      await expect(
        service.create({
          patientId: samplePatientId,
          departmentId: sampleDepartmentId,
          admissionType: AdmissionType.EMERGENCY,
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('findAll', () => {
    it('returns admissions ordered by createdAt descending', async () => {
      prisma.admission.findMany.mockResolvedValue([sampleAdmission]);

      const result = await service.findAll();

      expect(prisma.admission.findMany).toHaveBeenCalledWith({
        orderBy: { createdAt: 'desc' },
      });
      expect(result).toEqual([sampleAdmission]);
    });
  });

  describe('findOne', () => {
    it('returns an admission when found', async () => {
      prisma.admission.findUnique.mockResolvedValue(sampleAdmission);

      const result = await service.findOne(sampleAdmission.id);

      expect(prisma.admission.findUnique).toHaveBeenCalledWith({
        where: { id: sampleAdmission.id },
      });
      expect(result).toEqual(sampleAdmission);
    });

    it('throws NotFoundException (404) when admission does not exist', async () => {
      prisma.admission.findUnique.mockResolvedValue(null);

      await expect(service.findOne(sampleAdmission.id)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('throws BadRequestException (400) when body is empty', async () => {
      await expect(service.update(sampleAdmission.id, {})).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('throws NotFoundException (404) when admission does not exist', async () => {
      txMock.admission.findUnique.mockResolvedValue(null);

      await expect(
        service.update(sampleAdmission.id, {
          status: AdmissionStatus.CONFIRMED,
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it.each([AdmissionStatus.DISCHARGED, AdmissionStatus.CANCELLED])(
      'throws ConflictException (409) when modifying a %s admission',
      async (terminalStatus) => {
        txMock.admission.findUnique.mockResolvedValue({
          ...sampleAdmission,
          status: terminalStatus,
        });

        await expect(
          service.update(sampleAdmission.id, {
            departmentId: otherDepartmentId,
          }),
        ).rejects.toThrow(ConflictException);
        expect(txMock.admission.update).not.toHaveBeenCalled();
      },
    );

    it.each([
      [AdmissionStatus.REQUESTED, AdmissionStatus.DISCHARGED],
      [AdmissionStatus.CONFIRMED, AdmissionStatus.REQUESTED],
      [AdmissionStatus.CONFIRMED, AdmissionStatus.DISCHARGED],
      [AdmissionStatus.ADMITTED, AdmissionStatus.REQUESTED],
      [AdmissionStatus.ADMITTED, AdmissionStatus.CONFIRMED],
      [AdmissionStatus.ADMITTED, AdmissionStatus.CANCELLED],
    ])(
      'throws ConflictException (409) for invalid status transition %s -> %s',
      async (fromStatus, toStatus) => {
        txMock.admission.findUnique.mockResolvedValue({
          ...sampleAdmission,
          status: fromStatus,
        });

        await expect(
          service.update(sampleAdmission.id, {
            status: toStatus,
            dischargeDate:
              toStatus === AdmissionStatus.DISCHARGED
                ? '2026-12-30T10:00:00.000Z'
                : undefined,
          }),
        ).rejects.toThrow(ConflictException);
        expect(txMock.admission.update).not.toHaveBeenCalled();
      },
    );

    it('transitions REQUESTED -> CONFIRMED and updates department when no active allocation exists', async () => {
      const updated = {
        ...sampleAdmission,
        status: AdmissionStatus.CONFIRMED,
        departmentId: otherDepartmentId,
      };
      txMock.admission.findUnique.mockResolvedValue(sampleAdmission);
      txMock.department.findUnique.mockResolvedValue({ id: otherDepartmentId });
      txMock.bedAllocation.findFirst.mockResolvedValue(null);
      txMock.admission.update.mockResolvedValue(updated);

      const result = await service.update(sampleAdmission.id, {
        status: AdmissionStatus.CONFIRMED,
        departmentId: otherDepartmentId,
      });

      expect(prisma.$transaction).toHaveBeenCalledWith(
        expect.any(Function),
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
      expect(txMock.department.findUnique).toHaveBeenCalledWith({
        where: { id: otherDepartmentId },
      });
      expect(txMock.admission.update).toHaveBeenCalledWith({
        where: { id: sampleAdmission.id },
        data: {
          departmentId: otherDepartmentId,
          admissionDate: undefined,
          admissionType: undefined,
          status: AdmissionStatus.CONFIRMED,
          dischargeDate: undefined,
        },
      });
      expect(result).toEqual(updated);
    });

    it('rejects changing departmentId with ConflictException (409) when admission has an ACTIVE allocation', async () => {
      txMock.admission.findUnique.mockResolvedValue({
        ...sampleAdmission,
        status: AdmissionStatus.ADMITTED,
      });
      txMock.department.findUnique.mockResolvedValue({ id: otherDepartmentId });
      txMock.bedAllocation.findFirst.mockResolvedValue({
        id: sampleAllocationId,
        admissionId: sampleAdmission.id,
        bedId: sampleBedId,
        status: AllocationStatus.ACTIVE,
      });

      await expect(
        service.update(sampleAdmission.id, {
          departmentId: otherDepartmentId,
        }),
      ).rejects.toThrow(ConflictException);
      expect(txMock.admission.update).not.toHaveBeenCalled();
    });

    it('allows REQUESTED -> ADMITTED and REQUESTED -> CANCELLED without active allocation', async () => {
      txMock.admission.findUnique.mockResolvedValue(sampleAdmission);
      txMock.admission.update.mockResolvedValue({
        ...sampleAdmission,
        status: AdmissionStatus.ADMITTED,
      });

      await expect(
        service.update(sampleAdmission.id, {
          status: AdmissionStatus.ADMITTED,
        }),
      ).resolves.toMatchObject({ status: AdmissionStatus.ADMITTED });

      txMock.bedAllocation.findFirst.mockResolvedValue(null);
      txMock.admission.update.mockResolvedValue({
        ...sampleAdmission,
        status: AdmissionStatus.CANCELLED,
      });

      await expect(
        service.update(sampleAdmission.id, {
          status: AdmissionStatus.CANCELLED,
        }),
      ).resolves.toMatchObject({ status: AdmissionStatus.CANCELLED });
    });

    it('cancels a CONFIRMED admission without an allocation', async () => {
      const cancelled = {
        ...sampleAdmission,
        status: AdmissionStatus.CANCELLED,
      };
      txMock.admission.findUnique.mockResolvedValue({
        ...sampleAdmission,
        status: AdmissionStatus.CONFIRMED,
      });
      txMock.admission.update.mockResolvedValue(cancelled);
      txMock.bedAllocation.findFirst.mockResolvedValue(null);

      const result = await service.update(sampleAdmission.id, {
        status: AdmissionStatus.CANCELLED,
      });

      expect(txMock.bedAllocation.updateMany).not.toHaveBeenCalled();
      expect(txMock.bed.updateMany).not.toHaveBeenCalled();
      expect(result).toEqual(cancelled);
    });

    it('cancels a CONFIRMED admission with an ACTIVE allocation, cancels the allocation, and frees the bed', async () => {
      const cancelled = {
        ...sampleAdmission,
        status: AdmissionStatus.CANCELLED,
      };
      txMock.admission.findUnique.mockResolvedValue({
        ...sampleAdmission,
        status: AdmissionStatus.CONFIRMED,
      });
      txMock.admission.update.mockResolvedValue(cancelled);
      txMock.bedAllocation.findFirst.mockResolvedValue({
        id: sampleAllocationId,
        admissionId: sampleAdmission.id,
        bedId: sampleBedId,
        status: AllocationStatus.ACTIVE,
      });
      txMock.bedAllocation.updateMany.mockResolvedValue({ count: 1 });
      txMock.bed.updateMany.mockResolvedValue({ count: 1 });

      const result = await service.update(sampleAdmission.id, {
        status: AdmissionStatus.CANCELLED,
      });

      expect(txMock.bedAllocation.updateMany).toHaveBeenCalledWith({
        where: {
          id: sampleAllocationId,
          status: AllocationStatus.ACTIVE,
        },
        data: {
          status: AllocationStatus.CANCELLED,
          releasedAt: expect.any(Date),
        },
      });
      expect(txMock.bed.updateMany).toHaveBeenCalledWith({
        where: {
          id: sampleBedId,
          status: BedStatus.OCCUPIED,
        },
        data: {
          status: BedStatus.AVAILABLE,
        },
      });
      expect(result).toEqual(cancelled);
    });

    it('throws BadRequestException (400) when marking DISCHARGED without dischargeDate', async () => {
      txMock.admission.findUnique.mockResolvedValue({
        ...sampleAdmission,
        status: AdmissionStatus.ADMITTED,
      });

      await expect(
        service.update(sampleAdmission.id, {
          status: AdmissionStatus.DISCHARGED,
        }),
      ).rejects.toThrow(BadRequestException);
      expect(txMock.admission.update).not.toHaveBeenCalled();
    });

    it('throws BadRequestException (400) when dischargeDate is earlier than admissionDate', async () => {
      txMock.admission.findUnique.mockResolvedValue({
        ...sampleAdmission,
        status: AdmissionStatus.ADMITTED,
      });

      await expect(
        service.update(sampleAdmission.id, {
          status: AdmissionStatus.DISCHARGED,
          dischargeDate: '2026-12-27T10:00:00.000Z',
        }),
      ).rejects.toThrow(BadRequestException);
      expect(txMock.admission.update).not.toHaveBeenCalled();
    });

    it('throws BadRequestException (400) when dischargeDate is provided without DISCHARGED status', async () => {
      txMock.admission.findUnique.mockResolvedValue({
        ...sampleAdmission,
        status: AdmissionStatus.CONFIRMED,
      });

      await expect(
        service.update(sampleAdmission.id, {
          status: AdmissionStatus.ADMITTED,
          dischargeDate: '2026-12-30T10:00:00.000Z',
        }),
      ).rejects.toThrow(BadRequestException);
      expect(txMock.admission.update).not.toHaveBeenCalled();
    });

    it('discharges an ADMITTED admission without an allocation', async () => {
      const dischargeDate = '2026-12-30T10:00:00.000Z';
      const discharged = {
        ...sampleAdmission,
        status: AdmissionStatus.DISCHARGED,
        dischargeDate: new Date(dischargeDate),
      };
      txMock.admission.findUnique.mockResolvedValue({
        ...sampleAdmission,
        status: AdmissionStatus.ADMITTED,
      });
      txMock.admission.update.mockResolvedValue(discharged);
      txMock.bedAllocation.findFirst.mockResolvedValue(null);

      const result = await service.update(sampleAdmission.id, {
        status: AdmissionStatus.DISCHARGED,
        dischargeDate,
      });

      expect(txMock.admission.update).toHaveBeenCalledWith({
        where: { id: sampleAdmission.id },
        data: {
          departmentId: undefined,
          admissionDate: undefined,
          admissionType: undefined,
          status: AdmissionStatus.DISCHARGED,
          dischargeDate: new Date(dischargeDate),
        },
      });
      expect(txMock.bedAllocation.updateMany).not.toHaveBeenCalled();
      expect(txMock.bed.updateMany).not.toHaveBeenCalled();
      expect(result).toEqual(discharged);
    });

    it('discharges an ADMITTED admission with an ACTIVE allocation, releases the allocation, and frees the bed', async () => {
      const dischargeDate = '2026-12-30T10:00:00.000Z';
      const discharged = {
        ...sampleAdmission,
        status: AdmissionStatus.DISCHARGED,
        dischargeDate: new Date(dischargeDate),
      };
      txMock.admission.findUnique.mockResolvedValue({
        ...sampleAdmission,
        status: AdmissionStatus.ADMITTED,
      });
      txMock.admission.update.mockResolvedValue(discharged);
      txMock.bedAllocation.findFirst.mockResolvedValue({
        id: sampleAllocationId,
        admissionId: sampleAdmission.id,
        bedId: sampleBedId,
        status: AllocationStatus.ACTIVE,
      });
      txMock.bedAllocation.updateMany.mockResolvedValue({ count: 1 });
      txMock.bed.updateMany.mockResolvedValue({ count: 1 });

      const result = await service.update(sampleAdmission.id, {
        status: AdmissionStatus.DISCHARGED,
        dischargeDate,
      });

      expect(txMock.bedAllocation.updateMany).toHaveBeenCalledWith({
        where: {
          id: sampleAllocationId,
          status: AllocationStatus.ACTIVE,
        },
        data: {
          status: AllocationStatus.RELEASED,
          releasedAt: new Date(dischargeDate),
        },
      });
      expect(txMock.bed.updateMany).toHaveBeenCalledWith({
        where: {
          id: sampleBedId,
          status: BedStatus.OCCUPIED,
        },
        data: {
          status: BedStatus.AVAILABLE,
        },
      });
      expect(result).toEqual(discharged);
    });

    it('rolls back admission and allocation updates when bed release fails during discharge', async () => {
      let committedAdmissionStatus: AdmissionStatus = AdmissionStatus.ADMITTED;
      let committedAllocationStatus: AllocationStatus = AllocationStatus.ACTIVE;
      let committedBedStatus: BedStatus = BedStatus.MAINTENANCE;

      prisma.$transaction.mockImplementation(
        async (fn: (tx: typeof txMock) => Promise<unknown>) => {
          let stagedAdmissionStatus = committedAdmissionStatus;
          let stagedAllocationStatus = committedAllocationStatus;
          let stagedBedStatus = committedBedStatus;

          const localTx = {
            department: { findUnique: vi.fn() },
            admission: {
              findUnique: vi.fn(async () => ({
                ...sampleAdmission,
                status: stagedAdmissionStatus,
              })),
              update: vi.fn(
                async ({ data }: { data: { status: AdmissionStatus } }) => {
                  stagedAdmissionStatus = data.status;
                  return { ...sampleAdmission, status: stagedAdmissionStatus };
                },
              ),
            },
            bedAllocation: {
              findFirst: vi.fn(async () => ({
                id: sampleAllocationId,
                admissionId: sampleAdmission.id,
                bedId: sampleBedId,
                status: stagedAllocationStatus,
              })),
              updateMany: vi.fn(
                async ({ data }: { data: { status: AllocationStatus } }) => {
                  stagedAllocationStatus = data.status;
                  return { count: 1 };
                },
              ),
            },
            bed: {
              updateMany: vi.fn(
                async ({
                  where,
                  data,
                }: {
                  where: { status: BedStatus };
                  data: { status: BedStatus };
                }) => {
                  if (stagedBedStatus !== where.status) {
                    return { count: 0 };
                  }
                  stagedBedStatus = data.status;
                  return { count: 1 };
                },
              ),
            },
          };

          const result = await fn(localTx as unknown as typeof txMock);
          committedAdmissionStatus = stagedAdmissionStatus;
          committedAllocationStatus = stagedAllocationStatus;
          committedBedStatus = stagedBedStatus;
          return result;
        },
      );

      await expect(
        service.update(sampleAdmission.id, {
          status: AdmissionStatus.DISCHARGED,
          dischargeDate: '2026-12-30T10:00:00.000Z',
        }),
      ).rejects.toThrow(ConflictException);

      expect(committedAdmissionStatus).toBe(AdmissionStatus.ADMITTED);
      expect(committedAllocationStatus).toBe(AllocationStatus.ACTIVE);
      expect(committedBedStatus).toBe(BedStatus.MAINTENANCE);
    });

    it('throws NotFoundException (404) when target departmentId does not exist', async () => {
      txMock.admission.findUnique.mockResolvedValue(sampleAdmission);
      txMock.department.findUnique.mockResolvedValue(null);

      await expect(
        service.update(sampleAdmission.id, {
          departmentId: otherDepartmentId,
        }),
      ).rejects.toThrow(NotFoundException);
      expect(txMock.admission.update).not.toHaveBeenCalled();
    });

    it('handles concurrent P2025, P2003, and P2034 errors during update', async () => {
      txMock.admission.findUnique.mockResolvedValue(sampleAdmission);
      txMock.admission.update.mockRejectedValue({ code: 'P2025' });

      await expect(
        service.update(sampleAdmission.id, {
          admissionType: AdmissionType.ELECTIVE,
        }),
      ).rejects.toThrow(NotFoundException);

      txMock.department.findUnique.mockResolvedValue({ id: otherDepartmentId });
      txMock.bedAllocation.findFirst.mockResolvedValue(null);
      txMock.admission.update.mockRejectedValue({ code: 'P2003' });

      await expect(
        service.update(sampleAdmission.id, {
          departmentId: otherDepartmentId,
        }),
      ).rejects.toThrow(NotFoundException);

      prisma.$transaction.mockRejectedValueOnce({ code: 'P2034' });
      await expect(
        service.update(sampleAdmission.id, {
          admissionType: AdmissionType.ELECTIVE,
        }),
      ).rejects.toThrow(ConflictException);
    });
  });
});
