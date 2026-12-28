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
import { DashboardService } from './dashboard.service.js';

describe('DashboardService', () => {
  let service: DashboardService;
  let txMock: {
    patient: {
      count: ReturnType<typeof vi.fn>;
    };
    department: {
      count: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
    };
    ward: {
      count: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
    };
    bed: {
      groupBy: ReturnType<typeof vi.fn>;
    };
    admission: {
      count: ReturnType<typeof vi.fn>;
      groupBy: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
    };
    bedAllocation: {
      count: ReturnType<typeof vi.fn>;
    };
  };
  let prisma: {
    $transaction: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    txMock = {
      patient: {
        count: vi.fn(),
      },
      department: {
        count: vi.fn(),
        findMany: vi.fn(),
      },
      ward: {
        count: vi.fn(),
        findMany: vi.fn(),
      },
      bed: {
        groupBy: vi.fn(),
      },
      admission: {
        count: vi.fn(),
        groupBy: vi.fn(),
        findMany: vi.fn(),
      },
      bedAllocation: {
        count: vi.fn(),
      },
    };

    prisma = {
      $transaction: vi.fn(
        async (fn: (tx: typeof txMock) => Promise<unknown>) => fn(txMock),
      ),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DashboardService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<DashboardService>(DashboardService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getOverview', () => {
    it('returns zeroed metrics safely when the database is empty', async () => {
      txMock.patient.count.mockResolvedValue(0);
      txMock.department.count.mockResolvedValue(0);
      txMock.ward.count.mockResolvedValue(0);
      txMock.bed.groupBy.mockResolvedValue([]);
      txMock.admission.groupBy.mockResolvedValue([]);
      txMock.bedAllocation.count.mockResolvedValue(0);
      txMock.admission.count.mockResolvedValue(0);

      const result = await service.getOverview();

      expect(prisma.$transaction).toHaveBeenCalledWith(
        expect.any(Function),
        { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
      );
      expect(result).toEqual({
        totalPatients: 0,
        totalDepartments: 0,
        totalWards: 0,
        totalBeds: 0,
        availableBeds: 0,
        occupiedBeds: 0,
        cleaningBeds: 0,
        maintenanceBeds: 0,
        blockedBeds: 0,
        totalAdmissions: 0,
        requestedAdmissions: 0,
        confirmedAdmissions: 0,
        currentlyAdmittedPatients: 0,
        dischargedAdmissions: 0,
        cancelledAdmissions: 0,
        activeBedAllocations: 0,
        admissionsAwaitingBed: 0,
      });
    });

    it('returns aggregated counts including cancelledAdmissions, activeBedAllocations, and admissionsAwaitingBed', async () => {
      txMock.patient.count.mockResolvedValue(120);
      txMock.department.count.mockResolvedValue(4);
      txMock.ward.count.mockResolvedValue(10);
      txMock.bed.groupBy.mockResolvedValue([
        { status: BedStatus.AVAILABLE, _count: { _all: 15 } },
        { status: BedStatus.OCCUPIED, _count: { _all: 22 } },
        { status: BedStatus.CLEANING, _count: { _all: 3 } },
        { status: BedStatus.MAINTENANCE, _count: { _all: 2 } },
        { status: BedStatus.BLOCKED, _count: { _all: 1 } },
      ]);
      txMock.admission.groupBy.mockResolvedValue([
        { status: AdmissionStatus.REQUESTED, _count: { _all: 5 } },
        { status: AdmissionStatus.CONFIRMED, _count: { _all: 4 } },
        { status: AdmissionStatus.ADMITTED, _count: { _all: 22 } },
        { status: AdmissionStatus.DISCHARGED, _count: { _all: 80 } },
        { status: AdmissionStatus.CANCELLED, _count: { _all: 9 } },
      ]);
      txMock.bedAllocation.count.mockResolvedValue(22);
      txMock.admission.count.mockResolvedValue(4);

      const result = await service.getOverview();

      expect(txMock.bedAllocation.count).toHaveBeenCalledWith({
        where: { status: AllocationStatus.ACTIVE },
      });
      expect(txMock.admission.count).toHaveBeenCalledWith({
        where: {
          status: {
            in: [AdmissionStatus.CONFIRMED, AdmissionStatus.ADMITTED],
          },
          allocations: {
            none: {
              status: AllocationStatus.ACTIVE,
            },
          },
        },
      });
      expect(result).toEqual({
        totalPatients: 120,
        totalDepartments: 4,
        totalWards: 10,
        totalBeds: 43,
        availableBeds: 15,
        occupiedBeds: 22,
        cleaningBeds: 3,
        maintenanceBeds: 2,
        blockedBeds: 1,
        totalAdmissions: 120,
        requestedAdmissions: 5,
        confirmedAdmissions: 4,
        currentlyAdmittedPatients: 22,
        dischargedAdmissions: 80,
        cancelledAdmissions: 9,
        activeBedAllocations: 22,
        admissionsAwaitingBed: 4,
      });
    });

    it('defaults omitted statuses to zero when only partial statuses exist', async () => {
      txMock.patient.count.mockResolvedValue(2);
      txMock.department.count.mockResolvedValue(1);
      txMock.ward.count.mockResolvedValue(1);
      txMock.bed.groupBy.mockResolvedValue([
        { status: BedStatus.AVAILABLE, _count: { _all: 5 } },
      ]);
      txMock.admission.groupBy.mockResolvedValue([
        { status: AdmissionStatus.ADMITTED, _count: { _all: 1 } },
      ]);
      txMock.bedAllocation.count.mockResolvedValue(1);
      txMock.admission.count.mockResolvedValue(0);

      const result = await service.getOverview();

      expect(result).toEqual({
        totalPatients: 2,
        totalDepartments: 1,
        totalWards: 1,
        totalBeds: 5,
        availableBeds: 5,
        occupiedBeds: 0,
        cleaningBeds: 0,
        maintenanceBeds: 0,
        blockedBeds: 0,
        totalAdmissions: 1,
        requestedAdmissions: 0,
        confirmedAdmissions: 0,
        currentlyAdmittedPatients: 1,
        dischargedAdmissions: 0,
        cancelledAdmissions: 0,
        activeBedAllocations: 1,
        admissionsAwaitingBed: 0,
      });
    });
  });

  describe('getBedOccupancy', () => {
    it('returns zero occupancy without dividing by zero when database is empty', async () => {
      txMock.department.findMany.mockResolvedValue([]);
      txMock.bed.groupBy.mockResolvedValue([]);

      const result = await service.getBedOccupancy();

      expect(prisma.$transaction).toHaveBeenCalledWith(
        expect.any(Function),
        { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
      );
      expect(result).toEqual({
        totalBeds: 0,
        occupiedBeds: 0,
        availableBeds: 0,
        occupancyPercentage: 0,
        byDepartment: [],
      });
    });

    it('calculates full department bed breakdowns summing to totalBeds including zero-bed departments', async () => {
      txMock.department.findMany.mockResolvedValue([
        {
          id: 'dept-cardiology',
          name: 'Cardiology',
          wards: [{ id: 'ward-1' }, { id: 'ward-2' }],
        },
        {
          id: 'dept-neurology',
          name: 'Neurology',
          wards: [{ id: 'ward-3' }],
        },
        {
          id: 'dept-pediatrics',
          name: 'Pediatrics',
          wards: [],
        },
      ]);

      txMock.bed.groupBy.mockResolvedValue([
        {
          wardId: 'ward-1',
          status: BedStatus.OCCUPIED,
          _count: { _all: 2 },
        },
        {
          wardId: 'ward-1',
          status: BedStatus.AVAILABLE,
          _count: { _all: 1 },
        },
        {
          wardId: 'ward-2',
          status: BedStatus.CLEANING,
          _count: { _all: 1 },
        },
        {
          wardId: 'ward-2',
          status: BedStatus.BLOCKED,
          _count: { _all: 1 },
        },
        {
          wardId: 'ward-3',
          status: BedStatus.OCCUPIED,
          _count: { _all: 1 },
        },
        {
          wardId: 'ward-3',
          status: BedStatus.AVAILABLE,
          _count: { _all: 1 },
        },
        {
          wardId: 'ward-3',
          status: BedStatus.MAINTENANCE,
          _count: { _all: 1 },
        },
      ]);

      const result = await service.getBedOccupancy();

      expect(result).toEqual({
        totalBeds: 8,
        occupiedBeds: 3,
        availableBeds: 2,
        occupancyPercentage: 37.5,
        byDepartment: [
          {
            departmentId: 'dept-cardiology',
            departmentName: 'Cardiology',
            totalBeds: 5,
            occupiedBeds: 2,
            availableBeds: 1,
            cleaningBeds: 1,
            maintenanceBeds: 0,
            blockedBeds: 1,
            occupancyPercentage: 40,
          },
          {
            departmentId: 'dept-neurology',
            departmentName: 'Neurology',
            totalBeds: 3,
            occupiedBeds: 1,
            availableBeds: 1,
            cleaningBeds: 0,
            maintenanceBeds: 1,
            blockedBeds: 0,
            occupancyPercentage: 33.33,
          },
          {
            departmentId: 'dept-pediatrics',
            departmentName: 'Pediatrics',
            totalBeds: 0,
            occupiedBeds: 0,
            availableBeds: 0,
            cleaningBeds: 0,
            maintenanceBeds: 0,
            blockedBeds: 0,
            occupancyPercentage: 0,
          },
        ],
      });

      for (const dept of result.byDepartment) {
        expect(
          dept.occupiedBeds +
            dept.availableBeds +
            dept.cleaningBeds +
            dept.maintenanceBeds +
            dept.blockedBeds,
        ).toBe(dept.totalBeds);
      }
    });
  });

  describe('getAdmissionStats', () => {
    it('returns zero counts for all statuses and types when database is empty', async () => {
      txMock.admission.groupBy.mockResolvedValue([]);

      const result = await service.getAdmissionStats();

      expect(prisma.$transaction).toHaveBeenCalledWith(
        expect.any(Function),
        { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
      );
      expect(result).toEqual({
        totalAdmissions: 0,
        byStatus: {
          [AdmissionStatus.REQUESTED]: 0,
          [AdmissionStatus.CONFIRMED]: 0,
          [AdmissionStatus.ADMITTED]: 0,
          [AdmissionStatus.DISCHARGED]: 0,
          [AdmissionStatus.CANCELLED]: 0,
        },
        byType: {
          [AdmissionType.EMERGENCY]: 0,
          [AdmissionType.ELECTIVE]: 0,
          [AdmissionType.TRANSFER]: 0,
        },
      });
    });

    it('returns admission counts grouped by status and admissionType with missing categories defaulted to zero', async () => {
      txMock.admission.groupBy
        .mockResolvedValueOnce([
          { status: AdmissionStatus.REQUESTED, _count: { _all: 3 } },
          { status: AdmissionStatus.ADMITTED, _count: { _all: 14 } },
          { status: AdmissionStatus.DISCHARGED, _count: { _all: 40 } },
        ])
        .mockResolvedValueOnce([
          { admissionType: AdmissionType.EMERGENCY, _count: { _all: 25 } },
          { admissionType: AdmissionType.ELECTIVE, _count: { _all: 32 } },
        ]);

      const result = await service.getAdmissionStats();

      expect(txMock.admission.groupBy).toHaveBeenNthCalledWith(1, {
        by: ['status'],
        _count: { _all: true },
      });
      expect(txMock.admission.groupBy).toHaveBeenNthCalledWith(2, {
        by: ['admissionType'],
        _count: { _all: true },
      });
      expect(result).toEqual({
        totalAdmissions: 57,
        byStatus: {
          [AdmissionStatus.REQUESTED]: 3,
          [AdmissionStatus.CONFIRMED]: 0,
          [AdmissionStatus.ADMITTED]: 14,
          [AdmissionStatus.DISCHARGED]: 40,
          [AdmissionStatus.CANCELLED]: 0,
        },
        byType: {
          [AdmissionType.EMERGENCY]: 25,
          [AdmissionType.ELECTIVE]: 32,
          [AdmissionType.TRANSFER]: 0,
        },
      });
    });
  });

  describe('getWardOccupancy', () => {
    it('returns empty ward occupancy safely when no wards exist', async () => {
      txMock.ward.findMany.mockResolvedValue([]);
      txMock.bed.groupBy.mockResolvedValue([]);

      const result = await service.getWardOccupancy();

      expect(prisma.$transaction).toHaveBeenCalledWith(
        expect.any(Function),
        { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
      );
      expect(result).toEqual({
        totalWards: 0,
        byWard: [],
      });
    });

    it('returns ward-level breakdown ordered by department and ward name including zero-bed wards', async () => {
      txMock.ward.findMany.mockResolvedValue([
        {
          id: 'ward-1',
          name: 'CCU-1',
          departmentId: 'dept-1',
          department: { name: 'Cardiology' },
        },
        {
          id: 'ward-2',
          name: 'ICU-A',
          departmentId: 'dept-1',
          department: { name: 'Cardiology' },
        },
        {
          id: 'ward-3',
          name: 'Neuro-Empty',
          departmentId: 'dept-2',
          department: { name: 'Neurology' },
        },
      ]);
      txMock.bed.groupBy.mockResolvedValue([
        { wardId: 'ward-1', status: BedStatus.OCCUPIED, _count: { _all: 2 } },
        { wardId: 'ward-1', status: BedStatus.AVAILABLE, _count: { _all: 1 } },
        { wardId: 'ward-2', status: BedStatus.CLEANING, _count: { _all: 1 } },
        {
          wardId: 'ward-2',
          status: BedStatus.MAINTENANCE,
          _count: { _all: 1 },
        },
        { wardId: 'ward-2', status: BedStatus.BLOCKED, _count: { _all: 1 } },
      ]);

      const result = await service.getWardOccupancy();

      expect(txMock.ward.findMany).toHaveBeenCalledWith({
        orderBy: [{ department: { name: 'asc' } }, { name: 'asc' }],
        select: {
          id: true,
          name: true,
          departmentId: true,
          department: {
            select: {
              name: true,
            },
          },
        },
      });
      expect(result).toEqual({
        totalWards: 3,
        byWard: [
          {
            wardId: 'ward-1',
            wardName: 'CCU-1',
            departmentId: 'dept-1',
            departmentName: 'Cardiology',
            totalBeds: 3,
            availableBeds: 1,
            occupiedBeds: 2,
            cleaningBeds: 0,
            maintenanceBeds: 0,
            blockedBeds: 0,
            occupancyPercentage: 66.67,
          },
          {
            wardId: 'ward-2',
            wardName: 'ICU-A',
            departmentId: 'dept-1',
            departmentName: 'Cardiology',
            totalBeds: 3,
            availableBeds: 0,
            occupiedBeds: 0,
            cleaningBeds: 1,
            maintenanceBeds: 1,
            blockedBeds: 1,
            occupancyPercentage: 0,
          },
          {
            wardId: 'ward-3',
            wardName: 'Neuro-Empty',
            departmentId: 'dept-2',
            departmentName: 'Neurology',
            totalBeds: 0,
            availableBeds: 0,
            occupiedBeds: 0,
            cleaningBeds: 0,
            maintenanceBeds: 0,
            blockedBeds: 0,
            occupancyPercentage: 0,
          },
        ],
      });
    });
  });

  describe('getPendingAdmissions', () => {
    it('returns an empty queue safely when no pending admissions exist', async () => {
      txMock.admission.findMany.mockResolvedValue([]);
      txMock.admission.groupBy.mockResolvedValue([]);

      const result = await service.getPendingAdmissions();

      expect(prisma.$transaction).toHaveBeenCalledWith(
        expect.any(Function),
        { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
      );
      expect(result).toEqual({
        total: 0,
        limit: 50,
        offset: 0,
        countsByCategory: {
          requestedAwaitingConfirmation: 0,
          confirmedAwaitingBed: 0,
          admittedAwaitingBed: 0,
        },
        items: [],
      });
    });

    it('filters out allocated CONFIRMED/ADMITTED admissions, selects minimal patient fields, distinguishes categories, and applies pagination', async () => {
      const oldestDate = new Date('2026-12-27T08:00:00.000Z');
      const middleDate = new Date('2026-12-28T09:00:00.000Z');
      const latestDate = new Date('2026-12-28T11:00:00.000Z');

      txMock.admission.findMany.mockResolvedValue([
        {
          id: 'adm-1',
          admissionDate: oldestDate,
          admissionType: AdmissionType.EMERGENCY,
          status: AdmissionStatus.ADMITTED,
          patient: {
            id: 'pat-1',
            patientNumber: 'PAT-001',
            firstName: 'Aarav',
            lastName: 'Sharma',
          },
          department: { id: 'dept-1', name: 'Cardiology' },
        },
        {
          id: 'adm-2',
          admissionDate: middleDate,
          admissionType: AdmissionType.ELECTIVE,
          status: AdmissionStatus.CONFIRMED,
          patient: {
            id: 'pat-2',
            patientNumber: 'PAT-002',
            firstName: 'Meera',
            lastName: null,
          },
          department: { id: 'dept-2', name: 'Neurology' },
        },
        {
          id: 'adm-3',
          admissionDate: latestDate,
          admissionType: AdmissionType.TRANSFER,
          status: AdmissionStatus.REQUESTED,
          patient: {
            id: 'pat-3',
            patientNumber: 'PAT-003',
            firstName: 'Rohan',
            lastName: 'Verma',
          },
          department: { id: 'dept-1', name: 'Cardiology' },
        },
      ]);

      txMock.admission.groupBy.mockResolvedValue([
        { status: AdmissionStatus.REQUESTED, _count: { _all: 4 } },
        { status: AdmissionStatus.CONFIRMED, _count: { _all: 2 } },
        { status: AdmissionStatus.ADMITTED, _count: { _all: 1 } },
      ]);

      const result = await service.getPendingAdmissions({
        limit: 10,
        offset: 5,
      });

      const expectedWhere = {
        OR: [
          { status: AdmissionStatus.REQUESTED },
          {
            status: {
              in: [AdmissionStatus.CONFIRMED, AdmissionStatus.ADMITTED],
            },
            allocations: {
              none: {
                status: AllocationStatus.ACTIVE,
              },
            },
          },
        ],
      };

      expect(txMock.admission.findMany).toHaveBeenCalledWith({
        where: expectedWhere,
        orderBy: [{ admissionDate: 'asc' }, { createdAt: 'asc' }],
        skip: 5,
        take: 10,
        select: {
          id: true,
          admissionDate: true,
          admissionType: true,
          status: true,
          patient: {
            select: {
              id: true,
              patientNumber: true,
              firstName: true,
              lastName: true,
            },
          },
          department: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });
      expect(txMock.admission.groupBy).toHaveBeenCalledWith({
        by: ['status'],
        where: expectedWhere,
        _count: { _all: true },
      });

      expect(result).toEqual({
        total: 7,
        limit: 10,
        offset: 5,
        countsByCategory: {
          requestedAwaitingConfirmation: 4,
          confirmedAwaitingBed: 2,
          admittedAwaitingBed: 1,
        },
        items: [
          {
            admissionId: 'adm-1',
            admissionDate: oldestDate,
            admissionType: AdmissionType.EMERGENCY,
            admissionStatus: AdmissionStatus.ADMITTED,
            queueCategory: 'ADMITTED_AWAITING_BED',
            patientId: 'pat-1',
            patientNumber: 'PAT-001',
            patientName: 'Aarav Sharma',
            departmentId: 'dept-1',
            departmentName: 'Cardiology',
          },
          {
            admissionId: 'adm-2',
            admissionDate: middleDate,
            admissionType: AdmissionType.ELECTIVE,
            admissionStatus: AdmissionStatus.CONFIRMED,
            queueCategory: 'CONFIRMED_AWAITING_BED',
            patientId: 'pat-2',
            patientNumber: 'PAT-002',
            patientName: 'Meera',
            departmentId: 'dept-2',
            departmentName: 'Neurology',
          },
          {
            admissionId: 'adm-3',
            admissionDate: latestDate,
            admissionType: AdmissionType.TRANSFER,
            admissionStatus: AdmissionStatus.REQUESTED,
            queueCategory: 'REQUESTED_AWAITING_CONFIRMATION',
            patientId: 'pat-3',
            patientNumber: 'PAT-003',
            patientName: 'Rohan Verma',
            departmentId: 'dept-1',
            departmentName: 'Cardiology',
          },
        ],
      });
    });
  });
});
