import { Injectable } from '@nestjs/common';

import { Prisma } from '../generated/prisma/client.js';
import {
  AdmissionStatus,
  AdmissionType,
  AllocationStatus,
  BedStatus,
} from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  DEFAULT_PENDING_ADMISSIONS_LIMIT,
  PendingAdmissionsQueryDto,
} from './dto/pending-admissions-query.dto.js';

export interface DashboardOverview {
  totalPatients: number;
  totalDepartments: number;
  totalWards: number;
  totalBeds: number;
  availableBeds: number;
  occupiedBeds: number;
  cleaningBeds: number;
  maintenanceBeds: number;
  blockedBeds: number;
  totalAdmissions: number;
  requestedAdmissions: number;
  confirmedAdmissions: number;
  currentlyAdmittedPatients: number;
  dischargedAdmissions: number;
  cancelledAdmissions: number;
  activeBedAllocations: number;
  admissionsAwaitingBed: number;
}

export interface DepartmentBedOccupancy {
  departmentId: string;
  departmentName: string;
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  cleaningBeds: number;
  maintenanceBeds: number;
  blockedBeds: number;
  occupancyPercentage: number;
}

export interface BedOccupancyStats {
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  occupancyPercentage: number;
  byDepartment: DepartmentBedOccupancy[];
}

export interface WardBedOccupancy {
  wardId: string;
  wardName: string;
  departmentId: string;
  departmentName: string;
  totalBeds: number;
  availableBeds: number;
  occupiedBeds: number;
  cleaningBeds: number;
  maintenanceBeds: number;
  blockedBeds: number;
  occupancyPercentage: number;
}

export interface WardOccupancyStats {
  totalWards: number;
  byWard: WardBedOccupancy[];
}

export interface AdmissionStats {
  totalAdmissions: number;
  byStatus: Record<AdmissionStatus, number>;
  byType: Record<AdmissionType, number>;
}

export type PendingAdmissionCategory =
  | 'REQUESTED_AWAITING_CONFIRMATION'
  | 'CONFIRMED_AWAITING_BED'
  | 'ADMITTED_AWAITING_BED';

export interface PendingAdmissionCategoryCounts {
  requestedAwaitingConfirmation: number;
  confirmedAwaitingBed: number;
  admittedAwaitingBed: number;
}

export interface PendingAdmissionItem {
  admissionId: string;
  admissionDate: Date;
  admissionType: AdmissionType;
  admissionStatus: AdmissionStatus;
  queueCategory: PendingAdmissionCategory;
  patientId: string;
  patientNumber: string;
  patientName: string;
  departmentId: string;
  departmentName: string;
}

export interface PendingAdmissionsResponse {
  total: number;
  limit: number;
  offset: number;
  countsByCategory: PendingAdmissionCategoryCounts;
  items: PendingAdmissionItem[];
}

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  private calculateOccupancyPercentage(
    occupiedBeds: number,
    totalBeds: number,
  ): number {
    if (totalBeds === 0) {
      return 0;
    }

    return Number(((occupiedBeds / totalBeds) * 100).toFixed(2));
  }

  private buildBedStatusCounts(
    groups: Array<{ status: BedStatus; _count: { _all: number } }>,
  ): Record<BedStatus, number> {
    const counts: Record<BedStatus, number> = {
      [BedStatus.AVAILABLE]: 0,
      [BedStatus.OCCUPIED]: 0,
      [BedStatus.CLEANING]: 0,
      [BedStatus.MAINTENANCE]: 0,
      [BedStatus.BLOCKED]: 0,
    };

    for (const group of groups) {
      counts[group.status] = group._count._all;
    }

    return counts;
  }

  private buildAdmissionStatusCounts(
    groups: Array<{ status: AdmissionStatus; _count: { _all: number } }>,
  ): Record<AdmissionStatus, number> {
    const counts: Record<AdmissionStatus, number> = {
      [AdmissionStatus.REQUESTED]: 0,
      [AdmissionStatus.CONFIRMED]: 0,
      [AdmissionStatus.ADMITTED]: 0,
      [AdmissionStatus.DISCHARGED]: 0,
      [AdmissionStatus.CANCELLED]: 0,
    };

    for (const group of groups) {
      counts[group.status] = group._count._all;
    }

    return counts;
  }

  private buildAdmissionTypeCounts(
    groups: Array<{ admissionType: AdmissionType; _count: { _all: number } }>,
  ): Record<AdmissionType, number> {
    const counts: Record<AdmissionType, number> = {
      [AdmissionType.EMERGENCY]: 0,
      [AdmissionType.ELECTIVE]: 0,
      [AdmissionType.TRANSFER]: 0,
    };

    for (const group of groups) {
      counts[group.admissionType] = group._count._all;
    }

    return counts;
  }

  private mapQueueCategory(status: AdmissionStatus): PendingAdmissionCategory {
    if (status === AdmissionStatus.REQUESTED) {
      return 'REQUESTED_AWAITING_CONFIRMATION';
    }

    if (status === AdmissionStatus.CONFIRMED) {
      return 'CONFIRMED_AWAITING_BED';
    }

    return 'ADMITTED_AWAITING_BED';
  }

  async getOverview(): Promise<DashboardOverview> {
    return this.prisma.$transaction(
      async (tx) => {
        const [
          totalPatients,
          totalDepartments,
          totalWards,
          bedGroups,
          admissionGroups,
          activeBedAllocations,
          admissionsAwaitingBed,
        ] = await Promise.all([
          tx.patient.count(),
          tx.department.count(),
          tx.ward.count(),
          tx.bed.groupBy({
            by: ['status'],
            _count: { _all: true },
          }),
          tx.admission.groupBy({
            by: ['status'],
            _count: { _all: true },
          }),
          tx.bedAllocation.count({
            where: { status: AllocationStatus.ACTIVE },
          }),
          tx.admission.count({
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
          }),
        ]);

        const bedCounts = this.buildBedStatusCounts(bedGroups);
        const admissionCounts =
          this.buildAdmissionStatusCounts(admissionGroups);

        const totalBeds = Object.values(bedCounts).reduce(
          (sum, count) => sum + count,
          0,
        );
        const totalAdmissions = Object.values(admissionCounts).reduce(
          (sum, count) => sum + count,
          0,
        );

        return {
          totalPatients,
          totalDepartments,
          totalWards,
          totalBeds,
          availableBeds: bedCounts[BedStatus.AVAILABLE],
          occupiedBeds: bedCounts[BedStatus.OCCUPIED],
          cleaningBeds: bedCounts[BedStatus.CLEANING],
          maintenanceBeds: bedCounts[BedStatus.MAINTENANCE],
          blockedBeds: bedCounts[BedStatus.BLOCKED],
          totalAdmissions,
          requestedAdmissions: admissionCounts[AdmissionStatus.REQUESTED],
          confirmedAdmissions: admissionCounts[AdmissionStatus.CONFIRMED],
          currentlyAdmittedPatients: admissionCounts[AdmissionStatus.ADMITTED],
          dischargedAdmissions: admissionCounts[AdmissionStatus.DISCHARGED],
          cancelledAdmissions: admissionCounts[AdmissionStatus.CANCELLED],
          activeBedAllocations,
          admissionsAwaitingBed,
        };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
      },
    );
  }

  async getBedOccupancy(): Promise<BedOccupancyStats> {
    return this.prisma.$transaction(
      async (tx) => {
        const [departments, bedGroups] = await Promise.all([
          tx.department.findMany({
            orderBy: { name: 'asc' },
            select: {
              id: true,
              name: true,
              wards: {
                select: {
                  id: true,
                },
              },
            },
          }),
          tx.bed.groupBy({
            by: ['wardId', 'status'],
            _count: { _all: true },
          }),
        ]);

        const wardToDepartment = new Map<string, string>();
        const departmentStatsMap = new Map<
          string,
          {
            departmentId: string;
            departmentName: string;
            totalBeds: number;
            occupiedBeds: number;
            availableBeds: number;
            cleaningBeds: number;
            maintenanceBeds: number;
            blockedBeds: number;
          }
        >();

        for (const department of departments) {
          departmentStatsMap.set(department.id, {
            departmentId: department.id,
            departmentName: department.name,
            totalBeds: 0,
            occupiedBeds: 0,
            availableBeds: 0,
            cleaningBeds: 0,
            maintenanceBeds: 0,
            blockedBeds: 0,
          });

          for (const ward of department.wards) {
            wardToDepartment.set(ward.id, department.id);
          }
        }

        let totalBeds = 0;
        let occupiedBeds = 0;
        let availableBeds = 0;

        for (const group of bedGroups) {
          const count = group._count._all;
          totalBeds += count;
          if (group.status === BedStatus.OCCUPIED) {
            occupiedBeds += count;
          } else if (group.status === BedStatus.AVAILABLE) {
            availableBeds += count;
          }

          const departmentId = wardToDepartment.get(group.wardId);
          if (!departmentId) {
            continue;
          }

          const deptStats = departmentStatsMap.get(departmentId);
          if (!deptStats) {
            continue;
          }

          deptStats.totalBeds += count;
          if (group.status === BedStatus.OCCUPIED) {
            deptStats.occupiedBeds += count;
          } else if (group.status === BedStatus.AVAILABLE) {
            deptStats.availableBeds += count;
          } else if (group.status === BedStatus.CLEANING) {
            deptStats.cleaningBeds += count;
          } else if (group.status === BedStatus.MAINTENANCE) {
            deptStats.maintenanceBeds += count;
          } else if (group.status === BedStatus.BLOCKED) {
            deptStats.blockedBeds += count;
          }
        }

        const byDepartment: DepartmentBedOccupancy[] = Array.from(
          departmentStatsMap.values(),
        ).map((dept) => ({
          ...dept,
          occupancyPercentage: this.calculateOccupancyPercentage(
            dept.occupiedBeds,
            dept.totalBeds,
          ),
        }));

        return {
          totalBeds,
          occupiedBeds,
          availableBeds,
          occupancyPercentage: this.calculateOccupancyPercentage(
            occupiedBeds,
            totalBeds,
          ),
          byDepartment,
        };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
      },
    );
  }

  async getAdmissionStats(): Promise<AdmissionStats> {
    return this.prisma.$transaction(
      async (tx) => {
        const [statusGroups, typeGroups] = await Promise.all([
          tx.admission.groupBy({
            by: ['status'],
            _count: { _all: true },
          }),
          tx.admission.groupBy({
            by: ['admissionType'],
            _count: { _all: true },
          }),
        ]);

        const byStatus = this.buildAdmissionStatusCounts(statusGroups);
        const byType = this.buildAdmissionTypeCounts(typeGroups);
        const totalAdmissions = Object.values(byStatus).reduce(
          (sum, count) => sum + count,
          0,
        );

        return {
          totalAdmissions,
          byStatus,
          byType,
        };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
      },
    );
  }

  async getWardOccupancy(): Promise<WardOccupancyStats> {
    return this.prisma.$transaction(
      async (tx) => {
        const [wards, bedGroups] = await Promise.all([
          tx.ward.findMany({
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
          }),
          tx.bed.groupBy({
            by: ['wardId', 'status'],
            _count: { _all: true },
          }),
        ]);

        const wardStatsMap = new Map<
          string,
          {
            wardId: string;
            wardName: string;
            departmentId: string;
            departmentName: string;
            totalBeds: number;
            availableBeds: number;
            occupiedBeds: number;
            cleaningBeds: number;
            maintenanceBeds: number;
            blockedBeds: number;
          }
        >();

        for (const ward of wards) {
          wardStatsMap.set(ward.id, {
            wardId: ward.id,
            wardName: ward.name,
            departmentId: ward.departmentId,
            departmentName: ward.department.name,
            totalBeds: 0,
            availableBeds: 0,
            occupiedBeds: 0,
            cleaningBeds: 0,
            maintenanceBeds: 0,
            blockedBeds: 0,
          });
        }

        for (const group of bedGroups) {
          const wardStats = wardStatsMap.get(group.wardId);
          if (!wardStats) {
            continue;
          }

          const count = group._count._all;
          wardStats.totalBeds += count;
          if (group.status === BedStatus.AVAILABLE) {
            wardStats.availableBeds += count;
          } else if (group.status === BedStatus.OCCUPIED) {
            wardStats.occupiedBeds += count;
          } else if (group.status === BedStatus.CLEANING) {
            wardStats.cleaningBeds += count;
          } else if (group.status === BedStatus.MAINTENANCE) {
            wardStats.maintenanceBeds += count;
          } else if (group.status === BedStatus.BLOCKED) {
            wardStats.blockedBeds += count;
          }
        }

        const byWard: WardBedOccupancy[] = Array.from(
          wardStatsMap.values(),
        ).map((ward) => ({
          ...ward,
          occupancyPercentage: this.calculateOccupancyPercentage(
            ward.occupiedBeds,
            ward.totalBeds,
          ),
        }));

        return {
          totalWards: byWard.length,
          byWard,
        };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
      },
    );
  }

  async getPendingAdmissions(
    query: PendingAdmissionsQueryDto = {},
  ): Promise<PendingAdmissionsResponse> {
    const limit = query.limit ?? DEFAULT_PENDING_ADMISSIONS_LIMIT;
    const offset = query.offset ?? 0;

    const pendingWhere: Prisma.AdmissionWhereInput = {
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

    return this.prisma.$transaction(
      async (tx) => {
        const [rows, statusGroups] = await Promise.all([
          tx.admission.findMany({
            where: pendingWhere,
            orderBy: [{ admissionDate: 'asc' }, { createdAt: 'asc' }],
            skip: offset,
            take: limit,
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
          }),
          tx.admission.groupBy({
            by: ['status'],
            where: pendingWhere,
            _count: { _all: true },
          }),
        ]);

        const counts = this.buildAdmissionStatusCounts(statusGroups);
        const requestedAwaitingConfirmation =
          counts[AdmissionStatus.REQUESTED];
        const confirmedAwaitingBed = counts[AdmissionStatus.CONFIRMED];
        const admittedAwaitingBed = counts[AdmissionStatus.ADMITTED];
        const total =
          requestedAwaitingConfirmation +
          confirmedAwaitingBed +
          admittedAwaitingBed;

        const items: PendingAdmissionItem[] = rows.map((row) => ({
          admissionId: row.id,
          admissionDate: row.admissionDate,
          admissionType: row.admissionType,
          admissionStatus: row.status,
          queueCategory: this.mapQueueCategory(row.status),
          patientId: row.patient.id,
          patientNumber: row.patient.patientNumber,
          patientName: row.patient.lastName
            ? `${row.patient.firstName} ${row.patient.lastName}`.trim()
            : row.patient.firstName,
          departmentId: row.department.id,
          departmentName: row.department.name,
        }));

        return {
          total,
          limit,
          offset,
          countsByCategory: {
            requestedAwaitingConfirmation,
            confirmedAwaitingBed,
            admittedAwaitingBed,
          },
          items,
        };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
      },
    );
  }
}
