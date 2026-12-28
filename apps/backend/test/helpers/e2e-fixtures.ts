import crypto from 'node:crypto';

import {
  AdmissionStatus,
  AdmissionType,
  BedStatus,
  Gender,
} from '../../src/generated/prisma/enums.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { assertSafeTestDatabaseUrl } from './test-db-guard.js';

export interface CreatePatientFixtureInput {
  patientNumber?: string;
  firstName?: string;
  lastName?: string | null;
  gender?: Gender;
  phone?: string | null;
}

export interface CreateDepartmentFixtureInput {
  name?: string;
  description?: string | null;
}

export interface CreateWardFixtureInput {
  name?: string;
  departmentId: string;
}

export interface CreateBedFixtureInput {
  bedNumber?: string;
  bedType?: string;
  wardId: string;
  status?: BedStatus;
}

export interface CreateAdmissionFixtureInput {
  patientId: string;
  departmentId: string;
  admissionType?: AdmissionType;
  status?: AdmissionStatus;
  admissionDate?: Date;
  dischargeDate?: Date | null;
}

export class E2eFixtureHelper {
  private readonly patientIds: string[] = [];
  private readonly departmentIds: string[] = [];
  private readonly wardIds: string[] = [];
  private readonly bedIds: string[] = [];
  private readonly admissionIds: string[] = [];

  constructor(private readonly prisma: PrismaService) {}

  private uniqueSuffix(): string {
    return crypto.randomUUID();
  }

  private trackId(collection: string[], id: string): void {
    if (!collection.includes(id)) {
      collection.push(id);
    }
  }

  trackPatient(id: string): void {
    this.trackId(this.patientIds, id);
  }

  trackDepartment(id: string): void {
    this.trackId(this.departmentIds, id);
  }

  trackWard(id: string): void {
    this.trackId(this.wardIds, id);
  }

  trackBed(id: string): void {
    this.trackId(this.bedIds, id);
  }

  trackAdmission(id: string): void {
    this.trackId(this.admissionIds, id);
  }

  async createPatient(input: CreatePatientFixtureInput = {}) {
    assertSafeTestDatabaseUrl(process.env.DATABASE_URL);
    const suffix = this.uniqueSuffix();

    const patient = await this.prisma.patient.create({
      data: {
        patientNumber: input.patientNumber ?? `TEST-PAT-${suffix}`,
        firstName: input.firstName ?? `Patient-${suffix}`,
        lastName: input.lastName === undefined ? 'E2E' : input.lastName,
        gender: input.gender ?? Gender.NOT_SPECIFIED,
        phone: input.phone,
      },
    });

    this.trackPatient(patient.id);
    return patient;
  }

  async createDepartment(input: CreateDepartmentFixtureInput = {}) {
    assertSafeTestDatabaseUrl(process.env.DATABASE_URL);
    const suffix = this.uniqueSuffix();

    const department = await this.prisma.department.create({
      data: {
        name: input.name ?? `TEST-DEPT-${suffix}`,
        description: input.description,
      },
    });

    this.trackDepartment(department.id);
    return department;
  }

  async createWard(input: CreateWardFixtureInput) {
    assertSafeTestDatabaseUrl(process.env.DATABASE_URL);
    const suffix = this.uniqueSuffix();

    const ward = await this.prisma.ward.create({
      data: {
        name: input.name ?? `TEST-WARD-${suffix}`,
        departmentId: input.departmentId,
      },
    });

    this.trackWard(ward.id);
    return ward;
  }

  async createBed(input: CreateBedFixtureInput) {
    assertSafeTestDatabaseUrl(process.env.DATABASE_URL);
    const suffix = this.uniqueSuffix();

    const bed = await this.prisma.bed.create({
      data: {
        bedNumber: input.bedNumber ?? `TEST-BED-${suffix}`,
        bedType: input.bedType ?? 'GENERAL',
        wardId: input.wardId,
        status: input.status,
      },
    });

    this.trackBed(bed.id);
    return bed;
  }

  async createAdmission(input: CreateAdmissionFixtureInput) {
    assertSafeTestDatabaseUrl(process.env.DATABASE_URL);

    const admission = await this.prisma.admission.create({
      data: {
        patientId: input.patientId,
        departmentId: input.departmentId,
        admissionType: input.admissionType ?? AdmissionType.EMERGENCY,
        status: input.status,
        admissionDate: input.admissionDate,
        dischargeDate: input.dischargeDate,
      },
    });

    this.trackAdmission(admission.id);
    return admission;
  }

  async cleanup(): Promise<void> {
    assertSafeTestDatabaseUrl(process.env.DATABASE_URL);

    const allocationFilters: Array<{
      admissionId?: { in: string[] };
      bedId?: { in: string[] };
    }> = [];

    if (this.admissionIds.length > 0) {
      allocationFilters.push({ admissionId: { in: [...this.admissionIds] } });
    }
    if (this.bedIds.length > 0) {
      allocationFilters.push({ bedId: { in: [...this.bedIds] } });
    }

    if (allocationFilters.length > 0) {
      await this.prisma.bedAllocation.deleteMany({
        where: { OR: allocationFilters },
      });
    }

    if (this.admissionIds.length > 0) {
      await this.prisma.admission.deleteMany({
        where: { id: { in: [...this.admissionIds] } },
      });
    }

    if (this.bedIds.length > 0) {
      await this.prisma.bed.deleteMany({
        where: { id: { in: [...this.bedIds] } },
      });
    }

    if (this.wardIds.length > 0) {
      await this.prisma.ward.deleteMany({
        where: { id: { in: [...this.wardIds] } },
      });
    }

    if (this.departmentIds.length > 0) {
      await this.prisma.department.deleteMany({
        where: { id: { in: [...this.departmentIds] } },
      });
    }

    if (this.patientIds.length > 0) {
      await this.prisma.patient.deleteMany({
        where: { id: { in: [...this.patientIds] } },
      });
    }

    this.admissionIds.length = 0;
    this.bedIds.length = 0;
    this.wardIds.length = 0;
    this.departmentIds.length = 0;
    this.patientIds.length = 0;
  }
}
