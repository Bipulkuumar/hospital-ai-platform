import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  AdmissionStatus,
  AdmissionType,
} from '../generated/prisma/enums.js';
import { DashboardController } from './dashboard.controller.js';
import { DashboardService } from './dashboard.service.js';
import { PendingAdmissionsQueryDto } from './dto/pending-admissions-query.dto.js';

describe('DashboardController', () => {
  let controller: DashboardController;
  let service: {
    getOverview: ReturnType<typeof vi.fn>;
    getBedOccupancy: ReturnType<typeof vi.fn>;
    getAdmissionStats: ReturnType<typeof vi.fn>;
    getWardOccupancy: ReturnType<typeof vi.fn>;
    getPendingAdmissions: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    service = {
      getOverview: vi.fn(),
      getBedOccupancy: vi.fn(),
      getAdmissionStats: vi.fn(),
      getWardOccupancy: vi.fn(),
      getPendingAdmissions: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [DashboardController],
      providers: [
        {
          provide: DashboardService,
          useValue: service,
        },
      ],
    }).compile();

    controller = module.get<DashboardController>(DashboardController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('delegates getOverview to DashboardService', async () => {
    const overview = {
      totalPatients: 10,
      totalDepartments: 2,
      totalWards: 4,
      totalBeds: 20,
      availableBeds: 8,
      occupiedBeds: 10,
      cleaningBeds: 1,
      maintenanceBeds: 1,
      blockedBeds: 0,
      totalAdmissions: 15,
      requestedAdmissions: 2,
      confirmedAdmissions: 1,
      currentlyAdmittedPatients: 10,
      dischargedAdmissions: 1,
      cancelledAdmissions: 1,
      activeBedAllocations: 10,
      admissionsAwaitingBed: 1,
    };
    service.getOverview.mockResolvedValue(overview);

    const result = await controller.getOverview();

    expect(service.getOverview).toHaveBeenCalledOnce();
    expect(result).toEqual(overview);
  });

  it('delegates getBedOccupancy to DashboardService', async () => {
    const occupancy = {
      totalBeds: 20,
      occupiedBeds: 10,
      availableBeds: 8,
      occupancyPercentage: 50,
      byDepartment: [],
    };
    service.getBedOccupancy.mockResolvedValue(occupancy);

    const result = await controller.getBedOccupancy();

    expect(service.getBedOccupancy).toHaveBeenCalledOnce();
    expect(result).toEqual(occupancy);
  });

  it('delegates getAdmissionStats to DashboardService', async () => {
    const stats = {
      totalAdmissions: 15,
      byStatus: {
        [AdmissionStatus.REQUESTED]: 2,
        [AdmissionStatus.CONFIRMED]: 1,
        [AdmissionStatus.ADMITTED]: 10,
        [AdmissionStatus.DISCHARGED]: 1,
        [AdmissionStatus.CANCELLED]: 1,
      },
      byType: {
        [AdmissionType.EMERGENCY]: 5,
        [AdmissionType.ELECTIVE]: 8,
        [AdmissionType.TRANSFER]: 2,
      },
    };
    service.getAdmissionStats.mockResolvedValue(stats);

    const result = await controller.getAdmissionStats();

    expect(service.getAdmissionStats).toHaveBeenCalledOnce();
    expect(result).toEqual(stats);
  });

  it('delegates getWardOccupancy to DashboardService', async () => {
    const wardOccupancy = {
      totalWards: 0,
      byWard: [],
    };
    service.getWardOccupancy.mockResolvedValue(wardOccupancy);

    const result = await controller.getWardOccupancy();

    expect(service.getWardOccupancy).toHaveBeenCalledOnce();
    expect(result).toEqual(wardOccupancy);
  });

  it('delegates getPendingAdmissions to DashboardService', async () => {
    const pending = {
      total: 0,
      limit: 25,
      offset: 0,
      countsByCategory: {
        requestedAwaitingConfirmation: 0,
        confirmedAwaitingBed: 0,
        admittedAwaitingBed: 0,
      },
      items: [],
    };
    service.getPendingAdmissions.mockResolvedValue(pending);

    const result = await controller.getPendingAdmissions({
      limit: 25,
      offset: 0,
    });

    expect(service.getPendingAdmissions).toHaveBeenCalledWith({
      limit: 25,
      offset: 0,
    });
    expect(result).toEqual(pending);
  });

  describe('PendingAdmissionsQueryDto ValidationPipe behavior', () => {
    const pipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    });

    it('accepts omitted query params and transforms valid numeric strings', async () => {
      const emptyDto = (await pipe.transform(
        {},
        { type: 'query', metatype: PendingAdmissionsQueryDto },
      )) as PendingAdmissionsQueryDto;
      expect(emptyDto.limit).toBeUndefined();
      expect(emptyDto.offset).toBeUndefined();

      const validDto = (await pipe.transform(
        { limit: '25', offset: '10' },
        { type: 'query', metatype: PendingAdmissionsQueryDto },
      )) as PendingAdmissionsQueryDto;
      expect(validDto.limit).toBe(25);
      expect(validDto.offset).toBe(10);
    });

    it('rejects out-of-bounds, non-integer, and unknown pagination params', async () => {
      await expect(
        pipe.transform(
          { limit: '0' },
          { type: 'query', metatype: PendingAdmissionsQueryDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { limit: '101' },
          { type: 'query', metatype: PendingAdmissionsQueryDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { offset: '-1' },
          { type: 'query', metatype: PendingAdmissionsQueryDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { limit: '10.5' },
          { type: 'query', metatype: PendingAdmissionsQueryDto },
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { unknownParam: '1' },
          { type: 'query', metatype: PendingAdmissionsQueryDto },
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
