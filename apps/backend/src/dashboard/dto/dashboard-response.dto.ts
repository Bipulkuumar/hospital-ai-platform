import { ApiProperty } from '@nestjs/swagger';

import {
  AdmissionStatus,
  AdmissionType,
} from '../../generated/prisma/enums.js';
import type {
  AdmissionStats,
  BedOccupancyStats,
  DashboardOverview,
  DepartmentBedOccupancy,
  PendingAdmissionCategory,
  PendingAdmissionItem,
  PendingAdmissionsResponse,
  WardBedOccupancy,
  WardOccupancyStats,
} from '../dashboard.service.js';

export class DashboardOverviewDto implements DashboardOverview {
  @ApiProperty({ example: 120 })
  totalPatients: number;

  @ApiProperty({ example: 4 })
  totalDepartments: number;

  @ApiProperty({ example: 10 })
  totalWards: number;

  @ApiProperty({ example: 43 })
  totalBeds: number;

  @ApiProperty({ example: 15 })
  availableBeds: number;

  @ApiProperty({ example: 22 })
  occupiedBeds: number;

  @ApiProperty({ example: 3 })
  cleaningBeds: number;

  @ApiProperty({ example: 2 })
  maintenanceBeds: number;

  @ApiProperty({ example: 1 })
  blockedBeds: number;

  @ApiProperty({ example: 120 })
  totalAdmissions: number;

  @ApiProperty({ example: 5 })
  requestedAdmissions: number;

  @ApiProperty({ example: 4 })
  confirmedAdmissions: number;

  @ApiProperty({ example: 22 })
  currentlyAdmittedPatients: number;

  @ApiProperty({ example: 80 })
  dischargedAdmissions: number;

  @ApiProperty({
    description: 'Total count of CANCELLED admissions',
    example: 9,
  })
  cancelledAdmissions: number;

  @ApiProperty({
    description: 'Total count of ACTIVE bed allocation records',
    example: 22,
  })
  activeBedAllocations: number;

  @ApiProperty({
    description:
      'Count of CONFIRMED or ADMITTED admissions without an ACTIVE bed allocation',
    example: 4,
  })
  admissionsAwaitingBed: number;
}

export class DepartmentBedOccupancyDto implements DepartmentBedOccupancy {
  @ApiProperty({
    format: 'uuid',
    example: '11111111-1111-4111-8111-111111111111',
  })
  departmentId: string;

  @ApiProperty({ example: 'Cardiology' })
  departmentName: string;

  @ApiProperty({ example: 10 })
  totalBeds: number;

  @ApiProperty({ example: 6 })
  occupiedBeds: number;

  @ApiProperty({ example: 2 })
  availableBeds: number;

  @ApiProperty({ example: 1 })
  cleaningBeds: number;

  @ApiProperty({ example: 1 })
  maintenanceBeds: number;

  @ApiProperty({ example: 0 })
  blockedBeds: number;

  @ApiProperty({ example: 60 })
  occupancyPercentage: number;
}

export class BedOccupancyStatsDto implements BedOccupancyStats {
  @ApiProperty({ example: 43 })
  totalBeds: number;

  @ApiProperty({ example: 22 })
  occupiedBeds: number;

  @ApiProperty({ example: 15 })
  availableBeds: number;

  @ApiProperty({ example: 51.16 })
  occupancyPercentage: number;

  @ApiProperty({ type: [DepartmentBedOccupancyDto] })
  byDepartment: DepartmentBedOccupancyDto[];
}

export class WardBedOccupancyDto implements WardBedOccupancy {
  @ApiProperty({
    format: 'uuid',
    example: '33333333-3333-4333-8333-333333333333',
  })
  wardId: string;

  @ApiProperty({ example: 'ICU-A' })
  wardName: string;

  @ApiProperty({
    format: 'uuid',
    example: '11111111-1111-4111-8111-111111111111',
  })
  departmentId: string;

  @ApiProperty({ example: 'Cardiology' })
  departmentName: string;

  @ApiProperty({ example: 8 })
  totalBeds: number;

  @ApiProperty({ example: 2 })
  availableBeds: number;

  @ApiProperty({ example: 5 })
  occupiedBeds: number;

  @ApiProperty({ example: 1 })
  cleaningBeds: number;

  @ApiProperty({ example: 0 })
  maintenanceBeds: number;

  @ApiProperty({ example: 0 })
  blockedBeds: number;

  @ApiProperty({ example: 62.5 })
  occupancyPercentage: number;
}

export class WardOccupancyStatsDto implements WardOccupancyStats {
  @ApiProperty({ example: 10 })
  totalWards: number;

  @ApiProperty({ type: [WardBedOccupancyDto] })
  byWard: WardBedOccupancyDto[];
}

export class AdmissionStatusCountsDto {
  @ApiProperty({ example: 5 })
  REQUESTED: number;

  @ApiProperty({ example: 4 })
  CONFIRMED: number;

  @ApiProperty({ example: 22 })
  ADMITTED: number;

  @ApiProperty({ example: 80 })
  DISCHARGED: number;

  @ApiProperty({ example: 9 })
  CANCELLED: number;
}

export class AdmissionTypeCountsDto {
  @ApiProperty({ example: 45 })
  EMERGENCY: number;

  @ApiProperty({ example: 60 })
  ELECTIVE: number;

  @ApiProperty({ example: 15 })
  TRANSFER: number;
}

export class AdmissionStatsDto implements AdmissionStats {
  @ApiProperty({ example: 120 })
  totalAdmissions: number;

  @ApiProperty({ type: AdmissionStatusCountsDto })
  byStatus: AdmissionStatusCountsDto;

  @ApiProperty({ type: AdmissionTypeCountsDto })
  byType: AdmissionTypeCountsDto;
}

export class PendingAdmissionCategoryCountsDto {
  @ApiProperty({
    description: 'Admissions in REQUESTED status awaiting confirmation',
    example: 5,
  })
  requestedAwaitingConfirmation: number;

  @ApiProperty({
    description: 'CONFIRMED admissions without an ACTIVE bed allocation',
    example: 3,
  })
  confirmedAwaitingBed: number;

  @ApiProperty({
    description: 'ADMITTED admissions without an ACTIVE bed allocation',
    example: 1,
  })
  admittedAwaitingBed: number;
}

export class PendingAdmissionItemDto implements PendingAdmissionItem {
  @ApiProperty({
    format: 'uuid',
    example: '55555555-5555-4555-8555-555555555555',
  })
  admissionId: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-28T09:00:00.000Z',
  })
  admissionDate: Date;

  @ApiProperty({ enum: AdmissionType, example: AdmissionType.EMERGENCY })
  admissionType: AdmissionType;

  @ApiProperty({ enum: AdmissionStatus, example: AdmissionStatus.CONFIRMED })
  admissionStatus: AdmissionStatus;

  @ApiProperty({
    description: 'Operational pending queue category',
    enum: [
      'REQUESTED_AWAITING_CONFIRMATION',
      'CONFIRMED_AWAITING_BED',
      'ADMITTED_AWAITING_BED',
    ],
    example: 'CONFIRMED_AWAITING_BED',
  })
  queueCategory: PendingAdmissionCategory;

  @ApiProperty({
    format: 'uuid',
    example: '11111111-1111-4111-8111-111111111111',
  })
  patientId: string;

  @ApiProperty({ example: 'PAT-1001' })
  patientNumber: string;

  @ApiProperty({ example: 'Aarav Sharma' })
  patientName: string;

  @ApiProperty({
    format: 'uuid',
    example: '22222222-2222-4222-8222-222222222222',
  })
  departmentId: string;

  @ApiProperty({ example: 'Cardiology' })
  departmentName: string;
}

export class PendingAdmissionsResponseDto
  implements PendingAdmissionsResponse
{
  @ApiProperty({
    description: 'Total matching pending admissions across all categories',
    example: 9,
  })
  total: number;

  @ApiProperty({ example: 50 })
  limit: number;

  @ApiProperty({ example: 0 })
  offset: number;

  @ApiProperty({ type: PendingAdmissionCategoryCountsDto })
  countsByCategory: PendingAdmissionCategoryCountsDto;

  @ApiProperty({ type: [PendingAdmissionItemDto] })
  items: PendingAdmissionItemDto[];
}
