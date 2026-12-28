import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Gender } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PatientsService } from './patients.service.js';

describe('PatientsService', () => {
  let service: PatientsService;
  let prisma: {
    patient: {
      create: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
    };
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
    prisma = {
      patient: {
        create: vi.fn(),
        findMany: vi.fn(),
        findUnique: vi.fn(),
        update: vi.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PatientsService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<PatientsService>(PatientsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('returns registered patients ordered by createdAt descending', async () => {
      prisma.patient.findMany.mockResolvedValue([samplePatient]);

      const result = await service.findAll();

      expect(prisma.patient.findMany).toHaveBeenCalledWith({
        orderBy: { createdAt: 'desc' },
      });
      expect(result).toEqual([samplePatient]);
    });

    it('returns an empty array when no patients are registered', async () => {
      prisma.patient.findMany.mockResolvedValue([]);

      const result = await service.findAll();

      expect(prisma.patient.findMany).toHaveBeenCalledWith({
        orderBy: { createdAt: 'desc' },
      });
      expect(result).toEqual([]);
    });
  });

  describe('findOne', () => {
    it('returns a patient when found', async () => {
      prisma.patient.findUnique.mockResolvedValue(samplePatient);

      const result = await service.findOne(samplePatient.id);

      expect(prisma.patient.findUnique).toHaveBeenCalledWith({
        where: { id: samplePatient.id },
      });
      expect(result).toEqual(samplePatient);
    });

    it('throws NotFoundException (404) when patient does not exist', async () => {
      prisma.patient.findUnique.mockResolvedValue(null);

      await expect(service.findOne(samplePatient.id)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('throws BadRequestException (400) when body is empty', async () => {
      await expect(service.update(samplePatient.id, {})).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.patient.update).not.toHaveBeenCalled();
    });

    it('updates patient fields and parses dateOfBirth when valid', async () => {
      const updated = {
        ...samplePatient,
        patientNumber: 'PAT-002',
        firstName: 'Jane',
        dateOfBirth: new Date('1992-03-10T00:00:00.000Z'),
        gender: Gender.FEMALE,
        phone: '9123456789',
      };
      prisma.patient.update.mockResolvedValue(updated);

      const result = await service.update(samplePatient.id, {
        patientNumber: 'PAT-002',
        firstName: 'Jane',
        dateOfBirth: '1992-03-10T00:00:00.000Z',
        gender: Gender.FEMALE,
        phone: '9123456789',
      });

      expect(prisma.patient.update).toHaveBeenCalledWith({
        where: { id: samplePatient.id },
        data: {
          patientNumber: 'PAT-002',
          firstName: 'Jane',
          lastName: undefined,
          dateOfBirth: new Date('1992-03-10T00:00:00.000Z'),
          gender: Gender.FEMALE,
          phone: '9123456789',
        },
      });
      expect(result).toEqual(updated);
    });

    it('supports clearing nullable fields with null', async () => {
      const updated = {
        ...samplePatient,
        lastName: null,
        dateOfBirth: null,
        phone: null,
      };
      prisma.patient.update.mockResolvedValue(updated);

      const result = await service.update(samplePatient.id, {
        lastName: null,
        dateOfBirth: null,
        phone: null,
      });

      expect(prisma.patient.update).toHaveBeenCalledWith({
        where: { id: samplePatient.id },
        data: {
          patientNumber: undefined,
          firstName: undefined,
          lastName: null,
          dateOfBirth: null,
          gender: undefined,
          phone: null,
        },
      });
      expect(result).toEqual(updated);
    });

    it('throws NotFoundException (404) when updating a nonexistent patient (P2025)', async () => {
      prisma.patient.update.mockRejectedValue({ code: 'P2025' });

      await expect(
        service.update(samplePatient.id, { firstName: 'Jane' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws ConflictException (409) when updated patientNumber already exists (P2002)', async () => {
      prisma.patient.update.mockRejectedValue({ code: 'P2002' });

      await expect(
        service.update(samplePatient.id, { patientNumber: 'PAT-999' }),
      ).rejects.toThrow(ConflictException);
    });

    it('rethrows unexpected database errors', async () => {
      prisma.patient.update.mockRejectedValue(new Error('DB error'));

      await expect(
        service.update(samplePatient.id, { firstName: 'Jane' }),
      ).rejects.toThrow('DB error');
    });
  });
});
