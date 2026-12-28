import {
  Body,
  Controller,
  Delete,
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

import {
  DeleteResponseDto,
  ErrorResponseDto,
} from '../common/dto/api-response.dto.js';
import { CreateWardDto } from './dto/create-ward.dto.js';
import { UpdateWardDto } from './dto/update-ward.dto.js';
import { WardResponseDto } from './dto/ward-response.dto.js';
import { WardsService } from './wards.service.js';

@ApiTags('Wards')
@Controller('wards')
export class WardsController {
  constructor(private readonly wardsService: WardsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new ward in a department' })
  @ApiBody({ type: CreateWardDto })
  @ApiResponse({
    status: 201,
    description: 'Ward created successfully',
    type: WardResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Validation failed',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Department not found',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 409,
    description: 'Ward name already exists in the department',
    type: ErrorResponseDto,
  })
  create(@Body() dto: CreateWardDto) {
    return this.wardsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List all wards' })
  @ApiResponse({
    status: 200,
    description: 'List of wards ordered by name',
    type: [WardResponseDto],
  })
  findAll() {
    return this.wardsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a ward by ID' })
  @ApiParam({
    name: 'id',
    description: 'Ward UUID',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Ward details',
    type: WardResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid UUID format',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Ward not found',
    type: ErrorResponseDto,
  })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.wardsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a ward' })
  @ApiParam({
    name: 'id',
    description: 'Ward UUID',
    format: 'uuid',
  })
  @ApiBody({ type: UpdateWardDto })
  @ApiResponse({
    status: 200,
    description: 'Ward updated successfully',
    type: WardResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Validation failed or empty update payload',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Ward or department not found',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 409,
    description:
      'Ward name already exists in the department or ward has beds with active allocations',
    type: ErrorResponseDto,
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateWardDto,
  ) {
    return this.wardsService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a ward' })
  @ApiParam({
    name: 'id',
    description: 'Ward UUID',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Ward deleted successfully',
    type: DeleteResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid UUID format',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Ward not found',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 409,
    description: 'Ward has dependent beds',
    type: ErrorResponseDto,
  })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.wardsService.remove(id);
  }
}
