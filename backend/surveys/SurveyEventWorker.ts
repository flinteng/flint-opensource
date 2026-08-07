import { ProcessTraced } from '@backend/common/bull';
import {
  SurveyEventJobData,
  SurveyEventQueueName,
  SurveyEventType,
} from '@backend/job_queues/SurveyEventScheduler';
import { SlackNotificationsService } from '@backend/slack/notifications/slack_notifications.service';
import { OnQueueFailed, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';

import { SurveyCyclesService } from './survey-cycles.service';

@Processor(SurveyEventQueueName)
export class SurveyEventWorker {
  private readonly logger = new Logger(SurveyEventWorker.name);

  constructor(
    private readonly surveyCyclesService: SurveyCyclesService,
    private readonly slackNotificationsService: SlackNotificationsService,
  ) {}

  @ProcessTraced()
  async process(job: Job<SurveyEventJobData>) {
    this.logger.log(`Processing job: ${JSON.stringify(job.data)}`);
    const surveyCycle = await this.surveyCyclesService.getCycleDetails(
      job.data.surveyCycleToken,
      false,
      false,
      false,
    );
    if (!surveyCycle) {
      this.logger.log(
        `Survey not found or deleted for job: ${JSON.stringify(job.data)}`,
      );
      return;
    }
    switch (job.data.eventType) {
      case SurveyEventType.START:
        await this.surveyCyclesService.startCycle(job.data.surveyCycleToken);
        break;
      case SurveyEventType.END:
        await this.surveyCyclesService.endCycle(job.data.surveyCycleToken);
        break;
      case SurveyEventType.REMINDER:
        await this.surveyCyclesService.sendReminderNotifications(
          job.data.surveyCycleToken,
        );
        break;
    }
  }

  @OnQueueFailed()
  async handleFailure(job: Job, error: Error) {
    this.logger.error(`Job failed: ${job.id}`);
    this.logger.error(error);
    await this.slackNotificationsService.sendInternalNotification(
      `🚨 Failed to process survey event: ${JSON.stringify(job.data)}`,
    );
  }
}
