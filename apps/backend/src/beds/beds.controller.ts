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
import { BedsService } from './beds.service.js';
import { BedResponseDto } from './dto/bed-response.dto.js';
import { CreateBedDto } from './dto/create-bed.dto.js';
import { UpdateBedDto } from './dto/update-bed.dto.js';

@ApiTags('Beds')
@Controller('beds')
export class BedsController {
  constructor(private readonly bedsService: BedsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new bed in a ward' })
  @ApiBody({ type: CreateBedDto })
  @ApiResponse({
    status: 201,
    description: 'Bed created successfully',
    type: BedResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Validation failed',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Ward not found',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 409,
    description: 'Bed number already exists',
    type: ErrorResponseDto,
  })
  create(@Body() dto: CreateBedDto) {
    return this.bedsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List all beds' })
  @ApiResponse({
    status: 200,
    description: 'List of beds ordered by bedNumber',
    type: [BedResponseDto],
  })
  findAll() {
    return this.bedsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a bed by ID' })
  @ApiParam({
    name: 'id',
    description: 'Bed UUID',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Bed details',
    type: BedResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid UUID format',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Bed not found',
    type: ErrorResponseDto,
  })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.bedsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a bed' })
  @ApiParam({
    name: 'id',
    description: 'Bed UUID',
    format: 'uuid',
  })
  @ApiBody({ type: UpdateBedDto })
  @ApiResponse({
    status: 200,
    description: 'Bed updated successfully',
    type: BedResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Validation failed or empty update payload',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Bed or ward not found',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 409,
    description: 'Bed number already exists',
    type: ErrorResponseDto,
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBedDto,
  ) {
    return this.bedsService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a bed' })
  @ApiParam({
    name: 'id',
    description: 'Bed UUID',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Bed deleted successfully',
    type: DeleteResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid UUID format',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Bed not found',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 409,
    description:
      'Bed is occupied, has active allocations, or has dependent allocation records',
    type: ErrorResponseDto,
  })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.bedsService.remove(id);
  }
}
