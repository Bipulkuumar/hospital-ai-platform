import { BadRequestException, Injectable } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { UpdateHospitalSettingsDto } from './dto/update-hospital-settings.dto.js';

@Injectable()
export class HospitalSettingsService {
  private static readonly SINGLETON_KEY = 1;

  constructor(private readonly prisma: PrismaService) {}

  async getSettings() {
    const existing = await this.prisma.hospitalSettings.findUnique({
      where: { singletonKey: HospitalSettingsService.SINGLETON_KEY },
    });

    if (existing) {
      return existing;
    }

    return this.prisma.hospitalSettings.upsert({
      where: { singletonKey: HospitalSettingsService.SINGLETON_KEY },
      update: {},
      create: {
        singletonKey: HospitalSettingsService.SINGLETON_KEY,
      },
    });
  }

  async updateSettings(dto: UpdateHospitalSettingsDto) {
    if (
      dto.hospitalName === undefined &&
      dto.address === undefined &&
      dto.contactNumber === undefined &&
      dto.email === undefined &&
      dto.timeZone === undefined
    ) {
      throw new BadRequestException(
        'At least one field must be provided to update hospital settings',
      );
    }

    return this.prisma.hospitalSettings.upsert({
      where: { singletonKey: HospitalSettingsService.SINGLETON_KEY },
      update: {
        hospitalName: dto.hospitalName,
        address: dto.address,
        contactNumber: dto.contactNumber,
        email: dto.email,
        timeZone: dto.timeZone,
      },
      create: {
        singletonKey: HospitalSettingsService.SINGLETON_KEY,
        hospitalName: dto.hospitalName,
        address: dto.address,
        contactNumber: dto.contactNumber,
        email: dto.email,
        timeZone: dto.timeZone,
      },
    });
  }
}
