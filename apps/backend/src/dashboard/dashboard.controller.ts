import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ErrorResponseDto } from '../common/dto/api-response.dto.js';
import { DashboardService } from './dashboard.service.js';
import {
  AdmissionStatsDto,
  BedOccupancyStatsDto,
  DashboardOverviewDto,
  PendingAdmissionsResponseDto,
  WardOccupancyStatsDto,
} from './dto/dashboard-response.dto.js';
import { PendingAdmissionsQueryDto } from './dto/pending-admissions-query.dto.js';

@ApiTags('Dashboard')
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Get aggregated hospital overview statistics' })
  @ApiResponse({
    status: 200,
    description:
      'Aggregated counts of patients, departments, wards, beds, admissions, active allocations, and admissions awaiting beds',
    type: DashboardOverviewDto,
  })
  getOverview() {
    return this.dashboardService.getOverview();
  }

  @Get('bed-occupancy')
  @ApiOperation({
    summary: 'Get hospital-wide and per-department bed occupancy metrics',
  })
  @ApiResponse({
    status: 200,
    description:
      'Bed occupancy statistics and full bed-status breakdown per department',
    type: BedOccupancyStatsDto,
  })
  getBedOccupancy() {
    return this.dashboardService.getBedOccupancy();
  }

  @Get('admission-stats')
  @ApiOperation({
    summary: 'Get admission counts grouped by status and admission type',
  })
  @ApiResponse({
    status: 200,
    description:
      'Total admissions and counts grouped by AdmissionStatus and AdmissionType',
    type: AdmissionStatsDto,
  })
  getAdmissionStats() {
    return this.dashboardService.getAdmissionStats();
  }

  @Get('ward-occupancy')
  @ApiOperation({
    summary: 'Get ward-level bed occupancy breakdown ordered by department and ward',
  })
  @ApiResponse({
    status: 200,
    description:
      'Ward count and per-ward bed status breakdown including wards with zero beds',
    type: WardOccupancyStatsDto,
  })
  getWardOccupancy() {
    return this.dashboardService.getWardOccupancy();
  }

  @Get('pending-admissions')
  @ApiOperation({
    summary:
      'Get operational work queue of admissions awaiting confirmation or bed allocation',
  })
  @ApiResponse({
    status: 200,
    description:
      'Bounded queue of REQUESTED admissions and CONFIRMED/ADMITTED admissions without an ACTIVE bed allocation, oldest first',
    type: PendingAdmissionsResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid pagination query parameters',
    type: ErrorResponseDto,
  })
  getPendingAdmissions(@Query() query: PendingAdmissionsQueryDto) {
    return this.dashboardService.getPendingAdmissions(query);
  }
}
