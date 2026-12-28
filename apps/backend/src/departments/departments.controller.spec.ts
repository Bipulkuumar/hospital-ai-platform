import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DepartmentsController } from './departments.controller.js';
import { DepartmentsService } from './departments.service.js';
import { CreateDepartmentDto } from './dto/create-department.dto.js';
import { UpdateDepartmentDto } from './dto/update-department.dto.js';

describe('DepartmentsController', () => {
  let controller: DepartmentsController;
  let service: {
    create: ReturnType<typeof vi.fn>;
    findAll: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };

  const sampleDepartment = {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Cardiology',
    description: 'Heart and vascular care',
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
      controllers: [DepartmentsController],
      providers: [
        {
          provide: DepartmentsService,
          useValue: service,
        },
      ],
    }).compile();

    controller = module.get<DepartmentsController>(DepartmentsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('delegates create to DepartmentsService', async () => {
    service.create.mockResolvedValue(sampleDepartment);

    const result = await controller.create({
      name: 'Cardiology',
      description: 'Heart and vascular care',
    });

    expect(service.create).toHaveBeenCalledWith({
      name: 'Cardiology',
      description: 'Heart and vascular care',
    });
    expect(result).toEqual(sampleDepartment);
  });

  it('delegates findAll to DepartmentsService', async () => {
    service.findAll.mockResolvedValue([sampleDepartment]);

    const result = await controller.findAll();

    expect(service.findAll).toHaveBeenCalledOnce();
    expect(result).toEqual([sampleDepartment]);
  });

  it('delegates findOne to DepartmentsService', async () => {
    service.findOne.mockResolvedValue(sampleDepartment);

    const result = await controller.findOne(sampleDepartment.id);

    expect(service.findOne).toHaveBeenCalledWith(sampleDepartment.id);
    expect(result).toEqual(sampleDepartment);
  });

  it('delegates update to DepartmentsService', async () => {
    const updated = { ...sampleDepartment, name: 'Neurology' };
    service.update.mockResolvedValue(updated);

    const result = await controller.update(sampleDepartment.id, {
      name: 'Neurology',
    });

    expect(service.update).toHaveBeenCalledWith(sampleDepartment.id, {
      name: 'Neurology',
    });
    expect(result).toEqual(updated);
  });

  it('delegates remove to DepartmentsService', async () => {
    const response = {
      message: 'Department "Cardiology" deleted successfully',
      id: sampleDepartment.id,
    };
    service.remove.mockResolvedValue(response);

    const result = await controller.remove(sampleDepartment.id);

    expect(service.remove).toHaveBeenCalledWith(sampleDepartment.id);
    expect(result).toEqual(response);
  });

  describe('DTO ValidationPipe behavior', () => {
    const pipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    });

    it('trims department name in CreateDepartmentDto before validation', async () => {
      const dto = (await pipe.transform(
        { name: '  Cardiology  ', description: 'Heart care' },
        { type: 'body', metatype: CreateDepartmentDto },
      )) as CreateDepartmentDto;

      expect(dto.name).toBe('Cardiology');
      expect(dto.description).toBe('Heart care');
    });

    it('rejects whitespace-only name in CreateDepartmentDto', async () => {
      await expect(
        pipe.transform(
          { name: '   ' },
          { type: 'body', metatype: CreateDepartmentDto },
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('trims department name in UpdateDepartmentDto', async () => {
      const dto = (await pipe.transform(
        { name: '  ICU  ' },
        { type: 'body', metatype: UpdateDepartmentDto },
      )) as UpdateDepartmentDto;

      expect(dto.name).toBe('ICU');
    });

    it('rejects whitespace-only or null name in UpdateDepartmentDto', async () => {
      await expect(
        pipe.transform(
          { name: '   ' },
          { type: 'body', metatype: UpdateDepartmentDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { name: null },
          { type: 'body', metatype: UpdateDepartmentDto },
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
