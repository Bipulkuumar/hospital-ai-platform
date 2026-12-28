import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { ErrorResponseDto } from '../common/dto/api-response.dto.js';
import { BedAllocationsService } from './bed-allocations.service.js';
import { BedAllocationResponseDto } from './dto/bed-allocation-response.dto.js';
import { CreateBedAllocationDto } from './dto/create-bed-allocation.dto.js';

@ApiTags('Bed Allocations')
@Controller('bed-allocations')
export class BedAllocationsController {
  constructor(
    private readonly bedAllocationsService: BedAllocationsService,
  ) {}

  @Post()
  @ApiOperation({
    summary: 'Atomically allocate an available bed to an eligible admission',
  })
  @ApiBody({ type: CreateBedAllocationDto })
  @ApiResponse({
    status: 201,
    description: 'Bed allocated and marked OCCUPIED',
    type: BedAllocationResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Validation failed or bed department does not match admission',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Admission or bed not found',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 409,
    description:
      'Ineligible admission status, bed unavailable, active allocation exists, or concurrent conflict',
    type: ErrorResponseDto,
  })
  allocate(@Body() dto: CreateBedAllocationDto) {
    return this.bedAllocationsService.allocate(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List all bed allocations (active and historical)' })
  @ApiResponse({
    status: 200,
    description: 'List of bed allocations ordered by allocatedAt descending',
    type: [BedAllocationResponseDto],
  })
  findAll() {
    return this.bedAllocationsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get bed allocation details by ID' })
  @ApiParam({
    name: 'id',
    description: 'Bed allocation UUID',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Bed allocation details',
    type: BedAllocationResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid UUID format',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Bed allocation not found',
    type: ErrorResponseDto,
  })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.bedAllocationsService.findOne(id);
  }

  @Patch(':id/release')
  @ApiOperation({
    summary: 'Atomically release an active bed allocation and free the bed',
  })
  @ApiParam({
    name: 'id',
    description: 'Bed allocation UUID',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Allocation marked RELEASED and bed set back to AVAILABLE',
    type: BedAllocationResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid UUID format',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Bed allocation or bed not found',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 409,
    description: 'Allocation already released/cancelled or concurrent conflict',
    type: ErrorResponseDto,
  })
  release(@Param('id', ParseUUIDPipe) id: string) {
    return this.bedAllocationsService.release(id);
  }
}
