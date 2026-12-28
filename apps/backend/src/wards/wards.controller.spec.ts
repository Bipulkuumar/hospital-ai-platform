import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CreateWardDto } from './dto/create-ward.dto.js';
import { UpdateWardDto } from './dto/update-ward.dto.js';
import { WardsController } from './wards.controller.js';
import { WardsService } from './wards.service.js';

describe('WardsController', () => {
  let controller: WardsController;
  let service: {
    create: ReturnType<typeof vi.fn>;
    findAll: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };

  const sampleDepartmentId = '11111111-1111-4111-8111-111111111111';
  const sampleWard = {
    id: '33333333-3333-4333-8333-333333333333',
    name: 'ICU-A',
    departmentId: sampleDepartmentId,
    createdAt: new Date('2026-12-28T00:00:00.000Z'),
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
      controllers: [WardsController],
      providers: [
        {
          provide: WardsService,
          useValue: service,
        },
      ],
    }).compile();

    controller = module.get<WardsController>(WardsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('delegates create to WardsService', async () => {
    service.create.mockResolvedValue(sampleWard);

    const result = await controller.create({
      name: 'ICU-A',
      departmentId: sampleDepartmentId,
    });

    expect(service.create).toHaveBeenCalledWith({
      name: 'ICU-A',
      departmentId: sampleDepartmentId,
    });
    expect(result).toEqual(sampleWard);
  });

  it('delegates findAll to WardsService', async () => {
    service.findAll.mockResolvedValue([sampleWard]);

    const result = await controller.findAll();

    expect(service.findAll).toHaveBeenCalledOnce();
    expect(result).toEqual([sampleWard]);
  });

  it('delegates findOne to WardsService', async () => {
    service.findOne.mockResolvedValue(sampleWard);

    const result = await controller.findOne(sampleWard.id);

    expect(service.findOne).toHaveBeenCalledWith(sampleWard.id);
    expect(result).toEqual(sampleWard);
  });

  it('delegates update to WardsService', async () => {
    const updated = { ...sampleWard, name: 'ICU-B' };
    service.update.mockResolvedValue(updated);

    const result = await controller.update(sampleWard.id, { name: 'ICU-B' });

    expect(service.update).toHaveBeenCalledWith(sampleWard.id, {
      name: 'ICU-B',
    });
    expect(result).toEqual(updated);
  });

  it('delegates remove to WardsService', async () => {
    const response = {
      message: 'Ward "ICU-A" deleted successfully',
      id: sampleWard.id,
    };
    service.remove.mockResolvedValue(response);

    const result = await controller.remove(sampleWard.id);

    expect(service.remove).toHaveBeenCalledWith(sampleWard.id);
    expect(result).toEqual(response);
  });

  describe('DTO ValidationPipe behavior', () => {
    const pipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    });

    it('trims ward name in CreateWardDto before validation', async () => {
      const dto = (await pipe.transform(
        { name: '  ICU-A  ', departmentId: sampleDepartmentId },
        { type: 'body', metatype: CreateWardDto },
      )) as CreateWardDto;

      expect(dto.name).toBe('ICU-A');
      expect(dto.departmentId).toBe(sampleDepartmentId);
    });

    it('rejects whitespace-only name or invalid departmentId in CreateWardDto', async () => {
      await expect(
        pipe.transform(
          { name: '   ', departmentId: sampleDepartmentId },
          { type: 'body', metatype: CreateWardDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { name: 'ICU-A', departmentId: 'not-a-uuid' },
          { type: 'body', metatype: CreateWardDto },
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('trims ward name in UpdateWardDto', async () => {
      const dto = (await pipe.transform(
        { name: '  ICU-B  ' },
        { type: 'body', metatype: UpdateWardDto },
      )) as UpdateWardDto;

      expect(dto.name).toBe('ICU-B');
    });

    it('rejects whitespace-only or null fields in UpdateWardDto', async () => {
      await expect(
        pipe.transform(
          { name: '   ' },
          { type: 'body', metatype: UpdateWardDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { name: null },
          { type: 'body', metatype: UpdateWardDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { departmentId: null },
          { type: 'body', metatype: UpdateWardDto },
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
