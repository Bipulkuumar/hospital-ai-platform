import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { UpdateHospitalSettingsDto } from './dto/update-hospital-settings.dto.js';
import { HospitalSettingsController } from './hospital-settings.controller.js';
import { HospitalSettingsService } from './hospital-settings.service.js';

describe('HospitalSettingsController', () => {
  let controller: HospitalSettingsController;
  let service: {
    getSettings: ReturnType<typeof vi.fn>;
    updateSettings: ReturnType<typeof vi.fn>;
  };

  const sampleSettings = {
    id: '11111111-1111-4111-8111-111111111111',
    singletonKey: 1,
    hospitalName: 'City General Hospital',
    address: '123 Health Ave',
    contactNumber: '+1-555-0199',
    email: 'admin@hospital-ai.org',
    timeZone: 'UTC',
    createdAt: new Date('2026-12-28T00:00:00.000Z'),
    updatedAt: new Date('2026-12-28T00:00:00.000Z'),
  };

  beforeEach(async () => {
    service = {
      getSettings: vi.fn(),
      updateSettings: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [HospitalSettingsController],
      providers: [
        {
          provide: HospitalSettingsService,
          useValue: service,
        },
      ],
    }).compile();

    controller = module.get<HospitalSettingsController>(
      HospitalSettingsController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('delegates getSettings to HospitalSettingsService', async () => {
    service.getSettings.mockResolvedValue(sampleSettings);

    const result = await controller.getSettings();

    expect(service.getSettings).toHaveBeenCalledOnce();
    expect(result).toEqual(sampleSettings);
  });

  it('delegates updateSettings to HospitalSettingsService', async () => {
    const updated = { ...sampleSettings, timeZone: 'Asia/Kolkata' };
    service.updateSettings.mockResolvedValue(updated);

    const result = await controller.updateSettings({
      timeZone: 'Asia/Kolkata',
    });

    expect(service.updateSettings).toHaveBeenCalledWith({
      timeZone: 'Asia/Kolkata',
    });
    expect(result).toEqual(updated);
  });

  describe('DTO ValidationPipe behavior', () => {
    const pipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    });

    it('trims valid hospital settings fields', async () => {
      const dto = (await pipe.transform(
        {
          hospitalName: '  City General Hospital  ',
          address: '  123 Health Ave  ',
          contactNumber: '  +1-555-0199  ',
          email: '  admin@hospital-ai.org  ',
          timeZone: '  Asia/Kolkata  ',
        },
        { type: 'body', metatype: UpdateHospitalSettingsDto },
      )) as UpdateHospitalSettingsDto;

      expect(dto.hospitalName).toBe('City General Hospital');
      expect(dto.address).toBe('123 Health Ave');
      expect(dto.contactNumber).toBe('+1-555-0199');
      expect(dto.email).toBe('admin@hospital-ai.org');
      expect(dto.timeZone).toBe('Asia/Kolkata');
    });

    it('allows null for nullable fields (address, contactNumber, email) and rejects null for required fields', async () => {
      const dto = (await pipe.transform(
        { address: null, contactNumber: null, email: null },
        { type: 'body', metatype: UpdateHospitalSettingsDto },
      )) as UpdateHospitalSettingsDto;

      expect(dto.address).toBeNull();
      expect(dto.contactNumber).toBeNull();
      expect(dto.email).toBeNull();

      await expect(
        pipe.transform(
          { hospitalName: null },
          { type: 'body', metatype: UpdateHospitalSettingsDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { timeZone: null },
          { type: 'body', metatype: UpdateHospitalSettingsDto },
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects invalid email, contactNumber, whitespace-only hospitalName, and invalid IANA timeZone', async () => {
      await expect(
        pipe.transform(
          { hospitalName: '   ' },
          { type: 'body', metatype: UpdateHospitalSettingsDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { email: 'not-an-email' },
          { type: 'body', metatype: UpdateHospitalSettingsDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { contactNumber: 'abc' },
          { type: 'body', metatype: UpdateHospitalSettingsDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { timeZone: 'Mars/Olympus_Mons' },
          { type: 'body', metatype: UpdateHospitalSettingsDto },
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects non-whitelisted properties such as singletonKey', async () => {
      await expect(
        pipe.transform(
          { singletonKey: 2, hospitalName: 'Other' },
          { type: 'body', metatype: UpdateHospitalSettingsDto },
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
