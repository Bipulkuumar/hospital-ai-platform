import { Body, Controller, Get, Patch } from '@nestjs/common';
import {
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { ErrorResponseDto } from '../common/dto/api-response.dto.js';
import { HospitalSettingsResponseDto } from './dto/hospital-settings-response.dto.js';
import { UpdateHospitalSettingsDto } from './dto/update-hospital-settings.dto.js';
import { HospitalSettingsService } from './hospital-settings.service.js';

@ApiTags('Hospital Settings')
@Controller('hospital-settings')
export class HospitalSettingsController {
  constructor(
    private readonly hospitalSettingsService: HospitalSettingsService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Get singleton hospital configuration settings',
  })
  @ApiResponse({
    status: 200,
    description:
      'Current hospital settings (auto-initializes default singleton record if absent)',
    type: HospitalSettingsResponseDto,
  })
  getSettings() {
    return this.hospitalSettingsService.getSettings();
  }

  @Patch()
  @ApiOperation({
    summary: 'Update singleton hospital configuration settings',
  })
  @ApiBody({ type: UpdateHospitalSettingsDto })
  @ApiResponse({
    status: 200,
    description: 'Updated hospital configuration settings',
    type: HospitalSettingsResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Validation failed or empty update payload',
    type: ErrorResponseDto,
  })
  updateSettings(@Body() dto: UpdateHospitalSettingsDto) {
    return this.hospitalSettingsService.updateSettings(dto);
  }
}
