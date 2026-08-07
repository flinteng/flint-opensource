import { ProcessTraced } from '@backend/common/bull';
import {
  OneOnOneEventJobData,
  OneOnOneEventQueueName,
  OneOnOneEventType,
} from '@backend/job_queues/OneOnOneEventScheduler';
import { SlackNotificationsService } from '@backend/slack/notifications/slack_notifications.service';
import { OnQueueFailed, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';

import { OneOnOneAutomationService } from './one-on-one-automation.service';
import { OneOnOnesService } from './one-on-ones.service';

@Processor(OneOnOneEventQueueName)
export class OneOnOneEventWorker {
  private readonly logger = new Logger(OneOnOneEventWorker.name);

  constructor(
    private readonly slackNotificationsService: SlackNotificationsService,
    private readonly oneOnOneAutomationService: OneOnOneAutomationService,
    private readonly oneOnOnesService: OneOnOnesService,
  ) {}

  @ProcessTraced()
  async process(job: Job<OneOnOneEventJobData>) {
    this.logger.log(`Processing job: ${JSON.stringify(job.data)}`);
    switch (job.data.eventType) {
      case OneOnOneEventType.REMINDER: {
        const { oneOnOneToken, organizationToken } = job.data;
        await this.oneOnOneAutomationService.sendOneOnOneReminder(
          oneOnOneToken,
          organizationToken,
        );
        break;
      }
      case OneOnOneEventType.END: {
        const { oneOnOneToken, organizationToken } = job.data;
        await this.oneOnOnesService.end(oneOnOneToken, organizationToken, true);
      }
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
