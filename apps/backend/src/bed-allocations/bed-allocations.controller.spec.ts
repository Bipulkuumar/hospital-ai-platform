import {
  BadRequestException,
  ParseUUIDPipe,
  ValidationPipe,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AllocationStatus } from '../generated/prisma/enums.js';
import { BedAllocationsController } from './bed-allocations.controller.js';
import { BedAllocationsService } from './bed-allocations.service.js';
import { CreateBedAllocationDto } from './dto/create-bed-allocation.dto.js';

describe('BedAllocationsController', () => {
  let controller: BedAllocationsController;
  let service: {
    allocate: ReturnType<typeof vi.fn>;
    findAll: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    release: ReturnType<typeof vi.fn>;
  };

  const admissionId = '33333333-3333-4333-8333-333333333333';
  const bedId = '55555555-5555-4555-8555-555555555555';
  const sampleAllocation = {
    id: '77777777-7777-4777-8777-777777777777',
    admissionId,
    bedId,
    allocatedAt: new Date('2026-12-28T01:00:00.000Z'),
    releasedAt: null,
    status: AllocationStatus.ACTIVE,
    createdAt: new Date('2026-12-28T01:00:00.000Z'),
  };

  beforeEach(async () => {
    service = {
      allocate: vi.fn(),
      findAll: vi.fn(),
      findOne: vi.fn(),
      release: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [BedAllocationsController],
      providers: [
        {
          provide: BedAllocationsService,
          useValue: service,
        },
      ],
    }).compile();

    controller = module.get<BedAllocationsController>(BedAllocationsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('delegates allocate to BedAllocationsService', async () => {
    service.allocate.mockResolvedValue(sampleAllocation);

    const result = await controller.allocate({ admissionId, bedId });

    expect(service.allocate).toHaveBeenCalledWith({ admissionId, bedId });
    expect(result).toEqual(sampleAllocation);
  });

  it('delegates findAll to BedAllocationsService', async () => {
    service.findAll.mockResolvedValue([sampleAllocation]);

    const result = await controller.findAll();

    expect(service.findAll).toHaveBeenCalledOnce();
    expect(result).toEqual([sampleAllocation]);
  });

  it('delegates findOne to BedAllocationsService', async () => {
    service.findOne.mockResolvedValue(sampleAllocation);

    const result = await controller.findOne(sampleAllocation.id);

    expect(service.findOne).toHaveBeenCalledWith(sampleAllocation.id);
    expect(result).toEqual(sampleAllocation);
  });

  it('delegates release to BedAllocationsService', async () => {
    const released = {
      ...sampleAllocation,
      status: AllocationStatus.RELEASED,
      releasedAt: new Date('2026-12-28T02:00:00.000Z'),
    };
    service.release.mockResolvedValue(released);

    const result = await controller.release(sampleAllocation.id);

    expect(service.release).toHaveBeenCalledWith(sampleAllocation.id);
    expect(result).toEqual(released);
  });

  describe('DTO ValidationPipe and ParseUUIDPipe behavior', () => {
    const pipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    });
    const uuidPipe = new ParseUUIDPipe();

    it('accepts valid UUIDs in CreateBedAllocationDto and rejects invalid ones', async () => {
      const dto = (await pipe.transform(
        { admissionId, bedId },
        { type: 'body', metatype: CreateBedAllocationDto },
      )) as CreateBedAllocationDto;

      expect(dto.admissionId).toBe(admissionId);
      expect(dto.bedId).toBe(bedId);

      await expect(
        pipe.transform(
          { admissionId: 'invalid', bedId },
          { type: 'body', metatype: CreateBedAllocationDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { admissionId, bedId: 'invalid' },
          { type: 'body', metatype: CreateBedAllocationDto },
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects non-whitelisted fields such as status in CreateBedAllocationDto', async () => {
      await expect(
        pipe.transform(
          { admissionId, bedId, status: AllocationStatus.RELEASED },
          { type: 'body', metatype: CreateBedAllocationDto },
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('validates UUID path parameters with ParseUUIDPipe', async () => {
      await expect(
        uuidPipe.transform(sampleAllocation.id, { type: 'param', data: 'id' }),
      ).resolves.toBe(sampleAllocation.id);

      await expect(
        uuidPipe.transform('not-a-uuid', { type: 'param', data: 'id' }),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
