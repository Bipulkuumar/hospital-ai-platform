import {
  BadRequestException,
  ParseUUIDPipe,
  ValidationPipe,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { BedStatus } from '../generated/prisma/enums.js';
import { BedsController } from './beds.controller.js';
import { BedsService } from './beds.service.js';
import { CreateBedDto } from './dto/create-bed.dto.js';
import { UpdateBedDto } from './dto/update-bed.dto.js';

describe('BedsController', () => {
  let controller: BedsController;
  let service: {
    create: ReturnType<typeof vi.fn>;
    findAll: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };

  const sampleWardId = '11111111-1111-4111-8111-111111111111';
  const sampleBed = {
    id: '44444444-4444-4444-8444-444444444444',
    bedNumber: 'ICU-101',
    bedType: 'ICU',
    status: BedStatus.AVAILABLE,
    wardId: sampleWardId,
    createdAt: new Date('2026-12-28T00:00:00.000Z'),
    updatedAt: new Date('2026-12-28T00:00:00.000Z'),
  };

  beforeEach(async () => {
    service = {
      create: vi.fn(),
      findAll: vi.fn(),
      findOne: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [BedsController],
      providers: [
        {
          provide: BedsService,
          useValue: service,
        },
      ],
    }).compile();

    controller = module.get<BedsController>(BedsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('delegates create to BedsService', async () => {
    service.create.mockResolvedValue(sampleBed);

    const result = await controller.create({
      bedNumber: 'ICU-101',
      bedType: 'ICU',
      wardId: sampleWardId,
    });

    expect(service.create).toHaveBeenCalledWith({
      bedNumber: 'ICU-101',
      bedType: 'ICU',
      wardId: sampleWardId,
    });
    expect(result).toEqual(sampleBed);
  });

  it('delegates findAll to BedsService', async () => {
    service.findAll.mockResolvedValue([sampleBed]);

    const result = await controller.findAll();

    expect(service.findAll).toHaveBeenCalledOnce();
    expect(result).toEqual([sampleBed]);
  });

  it('delegates findOne to BedsService', async () => {
    service.findOne.mockResolvedValue(sampleBed);

    const result = await controller.findOne(sampleBed.id);

    expect(service.findOne).toHaveBeenCalledWith(sampleBed.id);
    expect(result).toEqual(sampleBed);
  });

  it('delegates update to BedsService', async () => {
    const updated = { ...sampleBed, status: BedStatus.CLEANING };
    service.update.mockResolvedValue(updated);

    const result = await controller.update(sampleBed.id, {
      status: BedStatus.CLEANING,
    });

    expect(service.update).toHaveBeenCalledWith(sampleBed.id, {
      status: BedStatus.CLEANING,
    });
    expect(result).toEqual(updated);
  });

  it('delegates remove to BedsService', async () => {
    const response = {
      message: 'Bed "ICU-101" deleted successfully',
      id: sampleBed.id,
    };
    service.remove.mockResolvedValue(response);

    const result = await controller.remove(sampleBed.id);

    expect(service.remove).toHaveBeenCalledWith(sampleBed.id);
    expect(result).toEqual(response);
  });

  describe('DTO ValidationPipe and ParseUUIDPipe behavior', () => {
    const pipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    });
    const uuidPipe = new ParseUUIDPipe();

    it('trims bedNumber and bedType in CreateBedDto before validation', async () => {
      const dto = (await pipe.transform(
        {
          bedNumber: '  ICU-101  ',
          bedType: '  ICU  ',
          wardId: sampleWardId,
        },
        { type: 'body', metatype: CreateBedDto },
      )) as CreateBedDto;

      expect(dto.bedNumber).toBe('ICU-101');
      expect(dto.bedType).toBe('ICU');
      expect(dto.wardId).toBe(sampleWardId);
      expect(dto.status).toBeUndefined();
    });

    it('accepts valid BedStatus and rejects invalid or null values in CreateBedDto', async () => {
      const validDto = (await pipe.transform(
        {
          bedNumber: 'ICU-101',
          bedType: 'ICU',
          wardId: sampleWardId,
          status: BedStatus.MAINTENANCE,
        },
        { type: 'body', metatype: CreateBedDto },
      )) as CreateBedDto;

      expect(validDto.status).toBe(BedStatus.MAINTENANCE);

      await expect(
        pipe.transform(
          {
            bedNumber: 'ICU-101',
            bedType: 'ICU',
            wardId: sampleWardId,
            status: 'INVALID_STATUS',
          },
          { type: 'body', metatype: CreateBedDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          {
            bedNumber: 'ICU-101',
            bedType: 'ICU',
            wardId: sampleWardId,
            status: null,
          },
          { type: 'body', metatype: CreateBedDto },
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects whitespace-only bedNumber, bedType, or invalid wardId in CreateBedDto', async () => {
      await expect(
        pipe.transform(
          { bedNumber: '   ', bedType: 'ICU', wardId: sampleWardId },
          { type: 'body', metatype: CreateBedDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { bedNumber: 'ICU-101', bedType: '   ', wardId: sampleWardId },
          { type: 'body', metatype: CreateBedDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { bedNumber: 'ICU-101', bedType: 'ICU', wardId: 'not-a-uuid' },
          { type: 'body', metatype: CreateBedDto },
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('trims fields and rejects invalid or null fields in UpdateBedDto', async () => {
      const dto = (await pipe.transform(
        {
          bedNumber: '  ICU-102  ',
          bedType: '  Step Down  ',
          status: BedStatus.BLOCKED,
        },
        { type: 'body', metatype: UpdateBedDto },
      )) as UpdateBedDto;

      expect(dto.bedNumber).toBe('ICU-102');
      expect(dto.bedType).toBe('Step Down');
      expect(dto.status).toBe(BedStatus.BLOCKED);

      await expect(
        pipe.transform(
          { bedNumber: '   ' },
          { type: 'body', metatype: UpdateBedDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { bedNumber: null },
          { type: 'body', metatype: UpdateBedDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { bedType: null },
          { type: 'body', metatype: UpdateBedDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { wardId: 'bad-uuid' },
          { type: 'body', metatype: UpdateBedDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { status: null },
          { type: 'body', metatype: UpdateBedDto },
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('validates UUID path parameters with ParseUUIDPipe', async () => {
      await expect(
        uuidPipe.transform(sampleBed.id, { type: 'param', data: 'id' }),
      ).resolves.toBe(sampleBed.id);

      await expect(
        uuidPipe.transform('not-a-uuid', { type: 'param', data: 'id' }),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
