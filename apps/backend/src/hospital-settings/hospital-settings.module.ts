import { Module } from '@nestjs/common';

import { HospitalSettingsController } from './hospital-settings.controller.js';
import { HospitalSettingsService } from './hospital-settings.service.js';

@Module({
  controllers: [HospitalSettingsController],
  providers: [HospitalSettingsService],
})
export class HospitalSettingsModule {}
