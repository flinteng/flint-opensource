import { BullModule } from '@nestjs/bull';
import { Module } from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';

import { ScheduledJobsExplorer } from './ScheduledJobsExplorer';
import { SchedulerQueueName, SchedulerService } from './scheduler.service';

@Module({
  imports: [
    DiscoveryModule,
    BullModule.registerQueue({
      name: SchedulerQueueName,
    }),
  ],
  providers: [SchedulerService, ScheduledJobsExplorer, SchedulerService],
})
export class SchedulerModule {}
