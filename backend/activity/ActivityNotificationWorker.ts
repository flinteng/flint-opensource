import { ProcessTraced } from '@backend/common/bull';
import {
  ActivityNotificationJobData,
  ActivityNotificationQueueName,
} from '@backend/job_queues/ActivityNotificationScheduler';
import { OnQueueFailed, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';

import { ActivityNotificationsService } from './activity_notifications.service';

@Processor(ActivityNotificationQueueName)
export class ActivityNotificationWorker {
  private readonly logger = new Logger(ActivityNotificationWorker.name);

  constructor(
    private readonly activityNotificationsService: ActivityNotificationsService,
  ) {}

  @ProcessTraced()
  async process(job: Job<ActivityNotificationJobData>) {
    this.logger.log(`Processing job: ${JSON.stringify(job.data)}`);
    await this.activityNotificationsService.sendDailyActivityNotification(
      job.data.userToken,
    );
  }

  @OnQueueFailed()
  async handleFailure(job: Job, error: Error) {
    this.logger.error(`Job failed: ${job.id}`);
    this.logger.error(error);
    this.logger.error(error.stack);
  }
}
