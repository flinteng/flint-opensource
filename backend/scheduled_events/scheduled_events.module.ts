import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ScheduledEvent } from './scheduled_event.entity';
import { ScheduledEventsController } from './scheduled_events.controller';
import { ScheduledEventsService } from './scheduled_events.service';

@Module({
  imports: [TypeOrmModule.forFeature([ScheduledEvent])],
  providers: [ScheduledEventsService],
  exports: [ScheduledEventsService],
  controllers: [ScheduledEventsController],
})
export class ScheduledEventsModule {}
