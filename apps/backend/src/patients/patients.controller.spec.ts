import {
  BadRequestException,
  ParseUUIDPipe,
  ValidationPipe,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Gender } from '../generated/prisma/enums.js';
import { UpdatePatientDto } from './dto/update-patient.dto.js';
import { PatientsController } from './patients.controller.js';
import { PatientsService } from './patients.service.js';

describe('PatientsController', () => {
  let controller: PatientsController;
  let service: {
    create: ReturnType<typeof vi.fn>;
    findAll: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
  };

  const samplePatient = {
    id: '11111111-1111-4111-8111-111111111111',
    patientNumber: 'PAT-001',
    firstName: 'John',
    lastName: 'Doe',
    dateOfBirth: new Date('1990-01-15T00:00:00.000Z'),
    gender: Gender.MALE,
    phone: '9876543210',
    createdAt: new Date('2026-12-28T00:00:00.000Z'),
    updatedAt: new Date('2026-12-28T00:00:00.000Z'),
  };

  beforeEach(async () => {
    service = {
      create: vi.fn(),
      findAll: vi.fn(),
      findOne: vi.fn(),
      update: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PatientsController],
      providers: [
        {
          provide: PatientsService,
          useValue: service,
        },
      ],
    }).compile();

    controller = module.get<PatientsController>(PatientsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('delegates findAll to PatientsService', async () => {
    service.findAll.mockResolvedValue([samplePatient]);

    const result = await controller.findAll();

    expect(service.findAll).toHaveBeenCalledOnce();
    expect(result).toEqual([samplePatient]);
  });

  it('delegates findOne to PatientsService', async () => {
    service.findOne.mockResolvedValue(samplePatient);

    const result = await controller.findOne(samplePatient.id);

    expect(service.findOne).toHaveBeenCalledWith(samplePatient.id);
    expect(result).toEqual(samplePatient);
  });

  it('delegates update to PatientsService', async () => {
    const updated = { ...samplePatient, firstName: 'Jane' };
    service.update.mockResolvedValue(updated);

    const result = await controller.update(samplePatient.id, {
      firstName: 'Jane',
    });

    expect(service.update).toHaveBeenCalledWith(samplePatient.id, {
      firstName: 'Jane',
    });
    expect(result).toEqual(updated);
  });

  it('delegates create to PatientsService', async () => {
    service.create.mockResolvedValue(samplePatient);

    const result = await controller.create({
      patientNumber: 'PAT-001',
      firstName: 'John',
      lastName: 'Doe',
      gender: Gender.MALE,
      phone: '9876543210',
    });

    expect(service.create).toHaveBeenCalledWith({
      patientNumber: 'PAT-001',
      firstName: 'John',
      lastName: 'Doe',
      gender: Gender.MALE,
      phone: '9876543210',
    });
    expect(result).toEqual(samplePatient);
  });

  describe('DTO ValidationPipe and ParseUUIDPipe behavior', () => {
    const pipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    });
    const uuidPipe = new ParseUUIDPipe();

    it('trims patientNumber and firstName and accepts partial UpdatePatientDto fields', async () => {
      const dto = (await pipe.transform(
        {
          patientNumber: '  PAT-200  ',
          firstName: '  Jane  ',
          lastName: 'Smith',
          dateOfBirth: '1992-03-10T00:00:00.000Z',
          gender: Gender.FEMALE,
          phone: '9123456789',
        },
        { type: 'body', metatype: UpdatePatientDto },
      )) as UpdatePatientDto;

      expect(dto.patientNumber).toBe('PAT-200');
      expect(dto.firstName).toBe('Jane');
      expect(dto.lastName).toBe('Smith');
      expect(dto.gender).toBe(Gender.FEMALE);
      expect(dto.phone).toBe('9123456789');
    });

    it('allows null for nullable fields and rejects null or whitespace-only required fields in UpdatePatientDto', async () => {
      const nullableDto = (await pipe.transform(
        { lastName: null, dateOfBirth: null, phone: null },
        { type: 'body', metatype: UpdatePatientDto },
      )) as UpdatePatientDto;

      expect(nullableDto.lastName).toBeNull();
      expect(nullableDto.dateOfBirth).toBeNull();
      expect(nullableDto.phone).toBeNull();

      await expect(
        pipe.transform(
          { patientNumber: '   ' },
          { type: 'body', metatype: UpdatePatientDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { firstName: '   ' },
          { type: 'body', metatype: UpdatePatientDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { patientNumber: null },
          { type: 'body', metatype: UpdatePatientDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { firstName: null },
          { type: 'body', metatype: UpdatePatientDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { gender: null },
          { type: 'body', metatype: UpdatePatientDto },
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects invalid phone, dateOfBirth, gender, or unknown fields in UpdatePatientDto', async () => {
      await expect(
        pipe.transform(
          { phone: '12345' },
          { type: 'body', metatype: UpdatePatientDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { dateOfBirth: 'not-a-date' },
          { type: 'body', metatype: UpdatePatientDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { gender: 'INVALID' },
          { type: 'body', metatype: UpdatePatientDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { unknownField: 'abc' },
          { type: 'body', metatype: UpdatePatientDto },
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('validates UUID path parameters with ParseUUIDPipe', async () => {
      await expect(
        uuidPipe.transform(samplePatient.id, { type: 'param', data: 'id' }),
      ).resolves.toBe(samplePatient.id);

      await expect(
        uuidPipe.transform('not-a-uuid', { type: 'param', data: 'id' }),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
