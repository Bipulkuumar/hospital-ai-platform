import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';

import {
  AdmissionStatus,
  AllocationStatus,
  BedStatus,
} from '../src/generated/prisma/enums.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { E2eFixtureHelper } from './helpers/e2e-fixtures.js';
import { closeE2eTestApp, createE2eTestApp } from './setup-e2e.js';

describe('BedAllocation Concurrency (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let fixtures: E2eFixtureHelper;

  beforeAll(async () => {
    app = await createE2eTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(() => {
    fixtures = new E2eFixtureHelper(prisma);
  });

  afterEach(async () => {
    await fixtures.cleanup();
  });

  afterAll(async () => {
    await closeE2eTestApp(app);
  });

  it('allows only one admission to allocate the same AVAILABLE bed under concurrent HTTP requests', async () => {
    const patientA = await fixtures.createPatient();
    const patientB = await fixtures.createPatient();
    const department = await fixtures.createDepartment();
    const ward = await fixtures.createWard({ departmentId: department.id });
    const bed = await fixtures.createBed({
      wardId: ward.id,
      status: BedStatus.AVAILABLE,
    });

    const admissionA = await fixtures.createAdmission({
      patientId: patientA.id,
      departmentId: department.id,
      status: AdmissionStatus.CONFIRMED,
    });
    const admissionB = await fixtures.createAdmission({
      patientId: patientB.id,
      departmentId: department.id,
      status: AdmissionStatus.ADMITTED,
    });

    const server = app.getHttpServer() as App;

    const [resA, resB] = await Promise.all([
      request(server)
        .post('/bed-allocations')
        .send({ admissionId: admissionA.id, bedId: bed.id }),
      request(server)
        .post('/bed-allocations')
        .send({ admissionId: admissionB.id, bedId: bed.id }),
    ]);

    const responses = [
      { admissionId: admissionA.id, response: resA },
      { admissionId: admissionB.id, response: resB },
    ];

    const statuses = responses.map((r) => r.response.status).sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const winner = responses.find((r) => r.response.status === 201)!;
    const loser = responses.find((r) => r.response.status === 409)!;

    expect(winner.response.body).toMatchObject({
      admissionId: winner.admissionId,
      bedId: bed.id,
      status: AllocationStatus.ACTIVE,
    });

    const activeBedAllocations = await prisma.bedAllocation.findMany({
      where: {
        bedId: bed.id,
        status: AllocationStatus.ACTIVE,
      },
    });
    expect(activeBedAllocations).toHaveLength(1);
    expect(activeBedAllocations[0]?.admissionId).toBe(winner.admissionId);

    const winnerActiveAllocations = await prisma.bedAllocation.findMany({
      where: {
        admissionId: winner.admissionId,
        status: AllocationStatus.ACTIVE,
      },
    });
    expect(winnerActiveAllocations).toHaveLength(1);

    const loserActiveAllocations = await prisma.bedAllocation.findMany({
      where: {
        admissionId: loser.admissionId,
        status: AllocationStatus.ACTIVE,
      },
    });
    expect(loserActiveAllocations).toHaveLength(0);

    const persistedBed = await prisma.bed.findUniqueOrThrow({
      where: { id: bed.id },
    });
    expect(persistedBed.status).toBe(BedStatus.OCCUPIED);

    console.info(
      `Scenario 1 observed: statuses=[${resA.status}, ${resB.status}], bedStatus=${persistedBed.status}, activeAllocationsForBed=${activeBedAllocations.length}, loserConflictMessage=${JSON.stringify((loser.response.body as { message?: unknown }).message)}`,
    );
  });

  it('Scenario 2: allows only one bed allocation when one CONFIRMED admission concurrently requests two AVAILABLE beds', async () => {
    const patient = await fixtures.createPatient();
    const department = await fixtures.createDepartment();
    const ward = await fixtures.createWard({ departmentId: department.id });
    const bed1 = await fixtures.createBed({
      wardId: ward.id,
      status: BedStatus.AVAILABLE,
    });
    const bed2 = await fixtures.createBed({
      wardId: ward.id,
      status: BedStatus.AVAILABLE,
    });
    const admission = await fixtures.createAdmission({
      patientId: patient.id,
      departmentId: department.id,
      status: AdmissionStatus.CONFIRMED,
    });

    const server = app.getHttpServer() as App;

    const [res1, res2] = await Promise.all([
      request(server)
        .post('/bed-allocations')
        .send({ admissionId: admission.id, bedId: bed1.id }),
      request(server)
        .post('/bed-allocations')
        .send({ admissionId: admission.id, bedId: bed2.id }),
    ]);

    const responses = [
      { bedId: bed1.id, response: res1 },
      { bedId: bed2.id, response: res2 },
    ];

    const statuses = responses.map((r) => r.response.status).sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const winner = responses.find((r) => r.response.status === 201)!;
    const loser = responses.find((r) => r.response.status === 409)!;

    expect(winner.response.body).toMatchObject({
      admissionId: admission.id,
      bedId: winner.bedId,
      status: AllocationStatus.ACTIVE,
    });

    const admissionActiveAllocations = await prisma.bedAllocation.findMany({
      where: {
        admissionId: admission.id,
        status: AllocationStatus.ACTIVE,
      },
    });
    expect(admissionActiveAllocations).toHaveLength(1);
    expect(admissionActiveAllocations[0]?.bedId).toBe(winner.bedId);

    const winnerBedActiveAllocations = await prisma.bedAllocation.findMany({
      where: {
        bedId: winner.bedId,
        status: AllocationStatus.ACTIVE,
      },
    });
    expect(winnerBedActiveAllocations).toHaveLength(1);

    const loserBedActiveAllocations = await prisma.bedAllocation.findMany({
      where: {
        bedId: loser.bedId,
        status: AllocationStatus.ACTIVE,
      },
    });
    expect(loserBedActiveAllocations).toHaveLength(0);

    const allTrackedAllocations = await prisma.bedAllocation.findMany({
      where: {
        OR: [
          { admissionId: admission.id },
          { bedId: { in: [bed1.id, bed2.id] } },
        ],
      },
    });
    expect(allTrackedAllocations).toHaveLength(1);

    const persistedBeds = await prisma.bed.findMany({
      where: { id: { in: [bed1.id, bed2.id] } },
    });
    expect(persistedBeds).toHaveLength(2);

    const occupiedBeds = persistedBeds.filter(
      (b) => b.status === BedStatus.OCCUPIED,
    );
    const availableBeds = persistedBeds.filter(
      (b) => b.status === BedStatus.AVAILABLE,
    );
    expect(occupiedBeds).toHaveLength(1);
    expect(occupiedBeds[0]?.id).toBe(winner.bedId);
    expect(availableBeds).toHaveLength(1);
    expect(availableBeds[0]?.id).toBe(loser.bedId);

    console.info(
      `Scenario 2 observed: statuses=[${res1.status}, ${res2.status}], winningBed=${winner.bedId}, occupiedCount=${occupiedBeds.length}, availableCount=${availableBeds.length}, loserConflictMessage=${JSON.stringify((loser.response.body as { message?: unknown }).message)}`,
    );
  });

  it('Scenario 3: allows only one release to succeed when two concurrent PATCH /bed-allocations/:id/release requests race', async () => {
    const patient = await fixtures.createPatient();
    const department = await fixtures.createDepartment();
    const ward = await fixtures.createWard({ departmentId: department.id });
    const bed = await fixtures.createBed({
      wardId: ward.id,
      status: BedStatus.AVAILABLE,
    });
    const admission = await fixtures.createAdmission({
      patientId: patient.id,
      departmentId: department.id,
      status: AdmissionStatus.CONFIRMED,
    });

    const server = app.getHttpServer() as App;

    const allocateResponse = await request(server)
      .post('/bed-allocations')
      .send({ admissionId: admission.id, bedId: bed.id })
      .expect(201);

    const allocationId = (allocateResponse.body as { id: string }).id;

    const initialAllocation = await prisma.bedAllocation.findUniqueOrThrow({
      where: { id: allocationId },
    });
    expect(initialAllocation.status).toBe(AllocationStatus.ACTIVE);

    const initialBed = await prisma.bed.findUniqueOrThrow({
      where: { id: bed.id },
    });
    expect(initialBed.status).toBe(BedStatus.OCCUPIED);

    const [releaseRes1, releaseRes2] = await Promise.all([
      request(server).patch(`/bed-allocations/${allocationId}/release`),
      request(server).patch(`/bed-allocations/${allocationId}/release`),
    ]);

    const responses = [releaseRes1, releaseRes2];
    const statuses = responses.map((r) => r.status).sort((a, b) => a - b);
    expect(statuses).toEqual([200, 409]);

    const winner = responses.find((r) => r.status === 200)!;
    const loser = responses.find((r) => r.status === 409)!;

    expect(winner.body).toMatchObject({
      id: allocationId,
      admissionId: admission.id,
      bedId: bed.id,
      status: AllocationStatus.RELEASED,
    });
    expect((winner.body as { releasedAt: string | null }).releasedAt).toBeTruthy();

    const matchingAllocations = await prisma.bedAllocation.findMany({
      where: { id: allocationId },
    });
    expect(matchingAllocations).toHaveLength(1);
    expect(matchingAllocations[0]?.status).toBe(AllocationStatus.RELEASED);
    expect(matchingAllocations[0]?.releasedAt).toBeInstanceOf(Date);

    const allRelatedAllocations = await prisma.bedAllocation.findMany({
      where: {
        OR: [{ admissionId: admission.id }, { bedId: bed.id }],
      },
    });
    expect(allRelatedAllocations).toHaveLength(1);

    const activeForAdmissionOrBed = await prisma.bedAllocation.findMany({
      where: {
        status: AllocationStatus.ACTIVE,
        OR: [{ admissionId: admission.id }, { bedId: bed.id }],
      },
    });
    expect(activeForAdmissionOrBed).toHaveLength(0);

    const finalBed = await prisma.bed.findUniqueOrThrow({
      where: { id: bed.id },
    });
    expect(finalBed.status).toBe(BedStatus.AVAILABLE);

    console.info(
      `Scenario 3 observed: statuses=[${releaseRes1.status}, ${releaseRes2.status}], allocationStatus=${matchingAllocations[0]?.status}, releasedAt=${matchingAllocations[0]?.releasedAt?.toISOString()}, bedStatus=${finalBed.status}, activeAllocationsRemaining=${activeForAdmissionOrBed.length}, loserConflictMessage=${JSON.stringify((loser.body as { message?: unknown }).message)}`,
    );
  });

  it('Scenario 4: concurrent bed allocation and admission cancellation leaves admission CANCELLED with no ACTIVE allocation and bed AVAILABLE', async () => {
    const patient = await fixtures.createPatient();
    const department = await fixtures.createDepartment();
    const ward = await fixtures.createWard({ departmentId: department.id });
    const bed = await fixtures.createBed({
      wardId: ward.id,
      status: BedStatus.AVAILABLE,
    });
    const admission = await fixtures.createAdmission({
      patientId: patient.id,
      departmentId: department.id,
      status: AdmissionStatus.CONFIRMED,
    });

    const server = app.getHttpServer() as App;

    const [allocRes, cancelRes] = await Promise.all([
      request(server)
        .post('/bed-allocations')
        .send({ admissionId: admission.id, bedId: bed.id }),
      request(server)
        .patch(`/admissions/${admission.id}`)
        .send({ status: AdmissionStatus.CANCELLED }),
    ]);

    const persistedAdmission = await prisma.admission.findUniqueOrThrow({
      where: { id: admission.id },
    });
    const activeAdmissionAllocations = await prisma.bedAllocation.findMany({
      where: {
        admissionId: admission.id,
        status: AllocationStatus.ACTIVE,
      },
    });
    const activeBedAllocations = await prisma.bedAllocation.findMany({
      where: {
        bedId: bed.id,
        status: AllocationStatus.ACTIVE,
      },
    });
    const allAllocations = await prisma.bedAllocation.findMany({
      where: {
        OR: [{ admissionId: admission.id }, { bedId: bed.id }],
      },
    });
    const persistedBed = await prisma.bed.findUniqueOrThrow({
      where: { id: bed.id },
    });

    console.info(
      `Scenario 4 observed: allocStatus=${allocRes.status}, cancelStatus=${cancelRes.status}, admissionStatus=${persistedAdmission.status}, bedStatus=${persistedBed.status}, totalAllocations=${allAllocations.length}, allocationStatuses=[${allAllocations.map((a) => a.status).join(',')}], allocBody=${JSON.stringify(allocRes.body)}, cancelBody=${JSON.stringify(cancelRes.body)}`,
    );

    expect([201, 409]).toContain(allocRes.status);
    expect(cancelRes.status).toBe(200);

    expect(persistedAdmission.status).toBe(AdmissionStatus.CANCELLED);
    expect(activeAdmissionAllocations).toHaveLength(0);
    expect(activeBedAllocations).toHaveLength(0);
    expect(persistedBed.status).toBe(BedStatus.AVAILABLE);

    if (allocRes.status === 201) {
      expect(allAllocations).toHaveLength(1);
      expect(allAllocations[0]?.status).toBe(AllocationStatus.CANCELLED);
      expect(allAllocations[0]?.releasedAt).toBeInstanceOf(Date);
    } else {
      expect(allAllocations).toHaveLength(0);
    }
  });

  it('Scenario 5: concurrent bed allocation and admission discharge leaves admission DISCHARGED with no ACTIVE allocation and bed AVAILABLE', async () => {
    const patient = await fixtures.createPatient();
    const department = await fixtures.createDepartment();
    const ward = await fixtures.createWard({ departmentId: department.id });
    const bed = await fixtures.createBed({
      wardId: ward.id,
      status: BedStatus.AVAILABLE,
    });
    const admission = await fixtures.createAdmission({
      patientId: patient.id,
      departmentId: department.id,
      status: AdmissionStatus.ADMITTED,
    });

    const dischargeDateIso = new Date(
      admission.admissionDate.getTime() + 60_000,
    ).toISOString();
    const server = app.getHttpServer() as App;

    const [allocRes, dischargeRes] = await Promise.all([
      request(server)
        .post('/bed-allocations')
        .send({ admissionId: admission.id, bedId: bed.id }),
      request(server).patch(`/admissions/${admission.id}`).send({
        status: AdmissionStatus.DISCHARGED,
        dischargeDate: dischargeDateIso,
      }),
    ]);

    const persistedAdmission = await prisma.admission.findUniqueOrThrow({
      where: { id: admission.id },
    });
    const activeAdmissionAllocations = await prisma.bedAllocation.findMany({
      where: {
        admissionId: admission.id,
        status: AllocationStatus.ACTIVE,
      },
    });
    const activeBedAllocations = await prisma.bedAllocation.findMany({
      where: {
        bedId: bed.id,
        status: AllocationStatus.ACTIVE,
      },
    });
    const allAllocations = await prisma.bedAllocation.findMany({
      where: {
        OR: [{ admissionId: admission.id }, { bedId: bed.id }],
      },
    });
    const persistedBed = await prisma.bed.findUniqueOrThrow({
      where: { id: bed.id },
    });

    console.info(
      `Scenario 5 observed: allocStatus=${allocRes.status}, dischargeStatus=${dischargeRes.status}, admissionStatus=${persistedAdmission.status}, dischargeDate=${persistedAdmission.dischargeDate?.toISOString()}, bedStatus=${persistedBed.status}, totalAllocations=${allAllocations.length}, allocationStatuses=[${allAllocations.map((a) => a.status).join(',')}], allocBody=${JSON.stringify(allocRes.body)}`,
    );

    expect([201, 409]).toContain(allocRes.status);
    expect(dischargeRes.status).toBe(200);

    expect(persistedAdmission.status).toBe(AdmissionStatus.DISCHARGED);
    expect(persistedAdmission.dischargeDate).toEqual(
      new Date(dischargeDateIso),
    );
    expect(activeAdmissionAllocations).toHaveLength(0);
    expect(activeBedAllocations).toHaveLength(0);
    expect(persistedBed.status).toBe(BedStatus.AVAILABLE);

    if (allocRes.status === 201) {
      expect(allAllocations).toHaveLength(1);
      expect(allAllocations[0]?.status).toBe(AllocationStatus.RELEASED);
      expect(allAllocations[0]?.releasedAt).toEqual(
        new Date(dischargeDateIso),
      );
    } else {
      expect(allAllocations).toHaveLength(0);
    }
  });
});
