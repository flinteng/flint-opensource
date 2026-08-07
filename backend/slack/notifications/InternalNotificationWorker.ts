import { ProcessTraced } from '@backend/common/bull';
import {
  InternalNotificationJobData,
  InternalNotificationQueueName,
  InternalNotificationType,
} from '@backend/job_queues/InternalNotificationScheduler';
import { OrganizationsService } from '@backend/organizations/organizations.service';
import { UsersService } from '@backend/users/users.service';
import { OnQueueFailed, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';

import { SlackNotificationsService } from './slack_notifications.service';

@Processor(InternalNotificationQueueName)
export class InternalNotificationWorker {
  private readonly logger = new Logger(InternalNotificationWorker.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly organizationsService: OrganizationsService,
    private readonly slackNotificationsService: SlackNotificationsService,
  ) {}

  @ProcessTraced()
  async process(job: Job<InternalNotificationJobData>) {
    this.logger.log(`Processing job: ${JSON.stringify(job.data)}`);
    if (job.data.eventType == InternalNotificationType.USER_ENROLLED) {
      const user = await this.usersService.getByToken(job.data.userToken);
      const organization = await this.organizationsService.getByToken(
        job.data.organizationToken,
      );
      const message = `:star: New enrolled user: [${organization.name}, ${user.name}, ${user.email}`;
      this.slackNotificationsService.sendInternalNotification(message);
    } else {
      this.logger.error(
        `Unknown event type (${
          job.data.eventType
        }) processing job: ${JSON.stringify(job.data)}`,
      );
    }
  }

  @OnQueueFailed()
  async handleFailure(job: Job, error: Error) {
    this.logger.error(`Job failed: ${job.id}`);
    this.logger.error(error);
    this.logger.error(error.stack);
  }
}
