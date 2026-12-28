import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PrismaService } from '../prisma/prisma.service.js';
import { HospitalSettingsService } from './hospital-settings.service.js';

describe('HospitalSettingsService', () => {
  let service: HospitalSettingsService;
  let prisma: {
    hospitalSettings: {
      findUnique: ReturnType<typeof vi.fn>;
      upsert: ReturnType<typeof vi.fn>;
    };
  };

  const sampleSettings = {
    id: '11111111-1111-4111-8111-111111111111',
    singletonKey: 1,
    hospitalName: 'Hospital AI',
    address: '123 Health Ave',
    contactNumber: '+1-555-0199',
    email: 'admin@hospital-ai.org',
    timeZone: 'UTC',
    createdAt: new Date('2026-12-28T00:00:00.000Z'),
    updatedAt: new Date('2026-12-28T00:00:00.000Z'),
  };

  beforeEach(async () => {
    prisma = {
      hospitalSettings: {
        findUnique: vi.fn(),
        upsert: vi.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HospitalSettingsService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<HospitalSettingsService>(HospitalSettingsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getSettings', () => {
    it('returns the existing singleton hospital settings record', async () => {
      prisma.hospitalSettings.findUnique.mockResolvedValue(sampleSettings);

      const result = await service.getSettings();

      expect(prisma.hospitalSettings.findUnique).toHaveBeenCalledWith({
        where: { singletonKey: 1 },
      });
      expect(prisma.hospitalSettings.upsert).not.toHaveBeenCalled();
      expect(result).toEqual(sampleSettings);
    });

    it('initializes and returns the singleton record when none exists yet', async () => {
      prisma.hospitalSettings.findUnique.mockResolvedValue(null);
      prisma.hospitalSettings.upsert.mockResolvedValue(sampleSettings);

      const result = await service.getSettings();

      expect(prisma.hospitalSettings.upsert).toHaveBeenCalledWith({
        where: { singletonKey: 1 },
        update: {},
        create: { singletonKey: 1 },
      });
      expect(result).toEqual(sampleSettings);
    });
  });

  describe('updateSettings', () => {
    it('throws BadRequestException (400) when body is empty', async () => {
      await expect(service.updateSettings({})).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.hospitalSettings.upsert).not.toHaveBeenCalled();
    });

    it('upserts partial updates against singletonKey 1 so only one record can exist', async () => {
      const updated = {
        ...sampleSettings,
        hospitalName: 'City General Hospital',
        timeZone: 'Asia/Kolkata',
      };
      prisma.hospitalSettings.upsert.mockResolvedValue(updated);

      const result = await service.updateSettings({
        hospitalName: 'City General Hospital',
        timeZone: 'Asia/Kolkata',
      });

      expect(prisma.hospitalSettings.upsert).toHaveBeenCalledWith({
        where: { singletonKey: 1 },
        update: {
          hospitalName: 'City General Hospital',
          address: undefined,
          contactNumber: undefined,
          email: undefined,
          timeZone: 'Asia/Kolkata',
        },
        create: {
          singletonKey: 1,
          hospitalName: 'City General Hospital',
          address: undefined,
          contactNumber: undefined,
          email: undefined,
          timeZone: 'Asia/Kolkata',
        },
      });
      expect(result).toEqual(updated);
    });

    it('supports clearing nullable fields with null', async () => {
      const updated = {
        ...sampleSettings,
        address: null,
        contactNumber: null,
        email: null,
      };
      prisma.hospitalSettings.upsert.mockResolvedValue(updated);

      const result = await service.updateSettings({
        address: null,
        contactNumber: null,
        email: null,
      });

      expect(prisma.hospitalSettings.upsert).toHaveBeenCalledWith({
        where: { singletonKey: 1 },
        update: {
          hospitalName: undefined,
          address: null,
          contactNumber: null,
          email: null,
          timeZone: undefined,
        },
        create: {
          singletonKey: 1,
          hospitalName: undefined,
          address: null,
          contactNumber: null,
          email: null,
          timeZone: undefined,
        },
      });
      expect(result).toEqual(updated);
    });
  });
});
