import { OneOnOneEventScheduler } from '@backend/job_queues/OneOnOneEventScheduler';
import { ReviewCycleBatchEventScheduler } from '@backend/job_queues/ReviewCycleBatchEventScheduler';
import { ReviewCycleEventScheduler } from '@backend/job_queues/ReviewCycleEventScheduler';
import { SurveyEventScheduler } from '@backend/job_queues/SurveyEventScheduler';
import { ScheduledJob } from '@backend/scheduler/ScheduledJob';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { exhaustiveCheck } from '@shared/exhaustiveCheck';
import {
  IScheduledEvent,
  ScheduledEventToken,
  ScheduledEventType,
  ScheduledEventUpdate,
  isAutoScheduleEvent,
} from '@shared/scheduled_event';
import {
  SupportedTimezone,
  getCurrentTimezoneDate,
  getCurrentTimezoneHour,
} from '@shared/timezones';
import { OrganizationToken } from '@shared/types';
import {
  DataSource,
  EntityManager,
  Equal,
  FindOptionsWhere,
  IsNull,
  LessThanOrEqual,
} from 'typeorm';

import { ScheduledEvent } from './scheduled_event.entity';

@Injectable()
export class ScheduledEventsService {
  private readonly logger = new Logger(ScheduledEventsService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly surveyEventScheduler: SurveyEventScheduler,
    private readonly reviewCycleEventScheduler: ReviewCycleEventScheduler,
    private readonly reviewCycleBatchEventScheduler: ReviewCycleBatchEventScheduler,
    private readonly oneOnOneEventScheduler: OneOnOneEventScheduler,
  ) {}

  async insert(
    details: ScheduledEventUpdate,
    type: ScheduledEventType,
    organizationToken: OrganizationToken,
    jobPayload?: string,
    entityManager?: EntityManager,
  ): Promise<IScheduledEvent> {
    const repository = this.getRepository(entityManager);
    const token = ScheduledEvent.generateToken();
    await repository.insert({
      ...details,
      jobPayload,
      organizationToken,
      token,
      type,
    });
    return this.get(token, entityManager) as any;
  }

  async update(
    token: ScheduledEventToken,
    details: ScheduledEventUpdate,
    entityManager?: EntityManager,
  ): Promise<IScheduledEvent> {
    const repository = this.getRepository(entityManager);
    await repository.update({ token: Equal(token) }, details);
    return this.get(token, entityManager) as any;
  }

  async delete(
    token: ScheduledEventToken,
    organizationToken: OrganizationToken,
    entityManager?: EntityManager,
  ) {
    const repository = this.getRepository(entityManager);
    await repository.delete({ token, organizationToken });
  }

  async get(token: ScheduledEventToken, entityManager?: EntityManager) {
    const repository = this.getRepository(entityManager);
    return await repository.findOneBy({
      token: Equal(token),
    });
  }

  getRepository(entityManager?: EntityManager) {
    return entityManager
      ? entityManager.getRepository(ScheduledEvent)
      : this.dataSource.getRepository(ScheduledEvent);
  }

  @ScheduledJob({ cron: '0 * * * *' })
  async checkForEvents() {
    const where: Array<FindOptionsWhere<ScheduledEvent>> = [];

    const supportedTimezones = Object.values(SupportedTimezone);
    for (const tzCode of supportedTimezones) {
      where.push({
        manual: false,
        processedDate: IsNull(),
        timezone: tzCode,
        hour: LessThanOrEqual(getCurrentTimezoneHour(tzCode)),
        date: getCurrentTimezoneDate(tzCode),
      });
    }
    const events = await this.getRepository().findBy(where);
    if (events.length === 0) {
      this.logger.log('No scheduled events found');
      return;
    }

    this.logger.log(`Running ${events.length} scheduled event(s)`);
    for (const event of events) {
      await this.processScheduledEvent(event);
    }
  }

  async processScheduledEvent(scheduledEvent: ScheduledEvent) {
    if (!isAutoScheduleEvent(scheduledEvent)) {
      throw new BadRequestException(
        `Cannot process manual scheduled event: ${scheduledEvent.token}`,
      );
    }

    try {
      const jobPayload = JSON.parse(scheduledEvent.jobPayload);
      let processed = false;
      switch (scheduledEvent.type) {
        case ScheduledEventType.SURVEY:
          await this.surveyEventScheduler.addJob(jobPayload);
          processed = true;
          break;
        case ScheduledEventType.REVIEW_CYCLE:
          await this.reviewCycleEventScheduler.addJob(jobPayload);
          processed = true;
          break;
        case ScheduledEventType.REVIEW_CYCLE_BATCH:
          await this.reviewCycleBatchEventScheduler.addJob(jobPayload);
          processed = true;
          break;
        case ScheduledEventType.ONE_ON_ONE:
          await this.oneOnOneEventScheduler.addJob(jobPayload);
          processed = true;
          break;
        default:
          exhaustiveCheck(scheduledEvent.type);
      }
      if (processed) {
        this.logger.log(
          `Scheduled job to process event: ${scheduledEvent.token}, ${scheduledEvent.type}`,
        );
        scheduledEvent.processedDate = new Date();
        await this.getRepository().save(scheduledEvent);
      } else {
        this.logger.error(
          `Cannot process unknown event type: ${scheduledEvent.token}, ${scheduledEvent.type}`,
        );
      }
    } catch (error) {
      this.logger.error(
        `Failed to process scheduled event: ${scheduledEvent.token}`,
        error.stack,
      );
    }
  }
}
