import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AppService } from './app.service.js';
import { PatientsModule } from './patients/patients.module.js';
import { DepartmentsModule } from './departments/departments.module.js';
import { WardsModule } from './wards/wards.module.js';
import { BedsModule } from './beds/beds.module.js';
import { AdmissionsModule } from './admissions/admissions.module.js';
import { BedAllocationsModule } from './bed-allocations/bed-allocations.module.js';
import { DashboardModule } from './dashboard/dashboard.module.js';
import { HospitalSettingsModule } from './hospital-settings/hospital-settings.module.js';

@Module({
  imports: [
    PrismaModule,
    PatientsModule,
    DepartmentsModule,
    WardsModule,
    BedsModule,
    AdmissionsModule,
    BedAllocationsModule,
    DashboardModule,
    HospitalSettingsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }
