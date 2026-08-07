import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindManyOptions, Repository } from 'typeorm';

import { ActivityEvent, RecordActivityEvent } from './activity_event.entity';

@Injectable()
export class ActivityService {
  private readonly logger = new Logger(ActivityService.name);

  constructor(
    @InjectRepository(ActivityEvent)
    private readonly activityEvents: Repository<ActivityEvent>,
  ) {}

  recordActivity(activityEvent: RecordActivityEvent) {
    return this.activityEvents.insert({
      ...activityEvent,
      token: ActivityEvent.generateToken(),
    });
  }

  findActivity(options: FindManyOptions<ActivityEvent>) {
    return this.activityEvents.find(options);
  }
}
