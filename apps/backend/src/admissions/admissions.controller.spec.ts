import {
  BadRequestException,
  ParseUUIDPipe,
  ValidationPipe,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  AdmissionStatus,
  AdmissionType,
} from '../generated/prisma/enums.js';
import { AdmissionsController } from './admissions.controller.js';
import { AdmissionsService } from './admissions.service.js';
import { CreateAdmissionDto } from './dto/create-admission.dto.js';
import { UpdateAdmissionDto } from './dto/update-admission.dto.js';

describe('AdmissionsController', () => {
  let controller: AdmissionsController;
  let service: {
    create: ReturnType<typeof vi.fn>;
    findAll: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
  };

  const samplePatientId = '11111111-1111-4111-8111-111111111111';
  const sampleDepartmentId = '22222222-2222-4222-8222-222222222222';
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
    service = {
      create: vi.fn(),
      findAll: vi.fn(),
      findOne: vi.fn(),
      update: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdmissionsController],
      providers: [
        {
          provide: AdmissionsService,
          useValue: service,
        },
      ],
    }).compile();

    controller = module.get<AdmissionsController>(AdmissionsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('delegates create to AdmissionsService', async () => {
    service.create.mockResolvedValue(sampleAdmission);

    const result = await controller.create({
      patientId: samplePatientId,
      departmentId: sampleDepartmentId,
      admissionType: AdmissionType.EMERGENCY,
    });

    expect(service.create).toHaveBeenCalledWith({
      patientId: samplePatientId,
      departmentId: sampleDepartmentId,
      admissionType: AdmissionType.EMERGENCY,
    });
    expect(result).toEqual(sampleAdmission);
  });

  it('delegates findAll to AdmissionsService', async () => {
    service.findAll.mockResolvedValue([sampleAdmission]);

    const result = await controller.findAll();

    expect(service.findAll).toHaveBeenCalledOnce();
    expect(result).toEqual([sampleAdmission]);
  });

  it('delegates findOne to AdmissionsService', async () => {
    service.findOne.mockResolvedValue(sampleAdmission);

    const result = await controller.findOne(sampleAdmission.id);

    expect(service.findOne).toHaveBeenCalledWith(sampleAdmission.id);
    expect(result).toEqual(sampleAdmission);
  });

  it('delegates update to AdmissionsService', async () => {
    const updated = { ...sampleAdmission, status: AdmissionStatus.CONFIRMED };
    service.update.mockResolvedValue(updated);

    const result = await controller.update(sampleAdmission.id, {
      status: AdmissionStatus.CONFIRMED,
    });

    expect(service.update).toHaveBeenCalledWith(sampleAdmission.id, {
      status: AdmissionStatus.CONFIRMED,
    });
    expect(result).toEqual(updated);
  });

  describe('DTO ValidationPipe and ParseUUIDPipe behavior', () => {
    const pipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    });
    const uuidPipe = new ParseUUIDPipe();

    it('validates CreateAdmissionDto fields and rejects invalid UUIDs or enums', async () => {
      const valid = (await pipe.transform(
        {
          patientId: samplePatientId,
          departmentId: sampleDepartmentId,
          admissionType: AdmissionType.ELECTIVE,
          admissionDate: '2026-12-28T10:00:00.000Z',
        },
        { type: 'body', metatype: CreateAdmissionDto },
      )) as CreateAdmissionDto;

      expect(valid.patientId).toBe(samplePatientId);
      expect(valid.admissionType).toBe(AdmissionType.ELECTIVE);

      await expect(
        pipe.transform(
          {
            patientId: 'invalid-uuid',
            departmentId: sampleDepartmentId,
            admissionType: AdmissionType.EMERGENCY,
          },
          { type: 'body', metatype: CreateAdmissionDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          {
            patientId: samplePatientId,
            departmentId: 'invalid-uuid',
            admissionType: AdmissionType.EMERGENCY,
          },
          { type: 'body', metatype: CreateAdmissionDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          {
            patientId: samplePatientId,
            departmentId: sampleDepartmentId,
            admissionType: 'WALK_IN',
          },
          { type: 'body', metatype: CreateAdmissionDto },
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects non-whitelisted fields such as status in CreateAdmissionDto or patientId in UpdateAdmissionDto', async () => {
      await expect(
        pipe.transform(
          {
            patientId: samplePatientId,
            departmentId: sampleDepartmentId,
            admissionType: AdmissionType.EMERGENCY,
            status: AdmissionStatus.ADMITTED,
          },
          { type: 'body', metatype: CreateAdmissionDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          {
            patientId: samplePatientId,
          },
          { type: 'body', metatype: UpdateAdmissionDto },
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects invalid or null fields in UpdateAdmissionDto', async () => {
      await expect(
        pipe.transform(
          { status: 'UNKNOWN' },
          { type: 'body', metatype: UpdateAdmissionDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { status: null },
          { type: 'body', metatype: UpdateAdmissionDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { dischargeDate: 'not-a-date' },
          { type: 'body', metatype: UpdateAdmissionDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { departmentId: null },
          { type: 'body', metatype: UpdateAdmissionDto },
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('validates UUID path parameters with ParseUUIDPipe', async () => {
      await expect(
        uuidPipe.transform(sampleAdmission.id, { type: 'param', data: 'id' }),
      ).resolves.toBe(sampleAdmission.id);

      await expect(
        uuidPipe.transform('not-a-uuid', { type: 'param', data: 'id' }),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
