import { Module } from '@nestjs/common';

import { BedAllocationsController } from './bed-allocations.controller.js';
import { BedAllocationsService } from './bed-allocations.service.js';

@Module({
  controllers: [BedAllocationsController],
  providers: [BedAllocationsService],
})
export class BedAllocationsModule {}
