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
import { AdmissionsService } from './admissions.service.js';
import { AdmissionResponseDto } from './dto/admission-response.dto.js';
import { CreateAdmissionDto } from './dto/create-admission.dto.js';
import { UpdateAdmissionDto } from './dto/update-admission.dto.js';

@ApiTags('Admissions')
@Controller('admissions')
export class AdmissionsController {
  constructor(private readonly admissionsService: AdmissionsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new admission request' })
  @ApiBody({ type: CreateAdmissionDto })
  @ApiResponse({
    status: 201,
    description: 'Admission request created with status REQUESTED',
    type: AdmissionResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Validation failed',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Patient or department not found',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 409,
    description: 'Patient already has an active admission',
    type: ErrorResponseDto,
  })
  create(@Body() dto: CreateAdmissionDto) {
    return this.admissionsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List all admissions' })
  @ApiResponse({
    status: 200,
    description: 'List of admissions ordered by createdAt descending',
    type: [AdmissionResponseDto],
  })
  findAll() {
    return this.admissionsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an admission by ID' })
  @ApiParam({
    name: 'id',
    description: 'Admission UUID',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Admission details',
    type: AdmissionResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid UUID format',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Admission not found',
    type: ErrorResponseDto,
  })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.admissionsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update admission details or status' })
  @ApiParam({
    name: 'id',
    description: 'Admission UUID',
    format: 'uuid',
  })
  @ApiBody({ type: UpdateAdmissionDto })
  @ApiResponse({
    status: 200,
    description: 'Admission updated successfully',
    type: AdmissionResponseDto,
  })
  @ApiResponse({
    status: 400,
    description:
      'Validation failed, empty payload, or missing/invalid dischargeDate',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Admission or department not found',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 409,
    description: 'Terminal admission or invalid status transition',
    type: ErrorResponseDto,
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAdmissionDto,
  ) {
    return this.admissionsService.update(id, dto);
  }
}
