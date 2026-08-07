import { ProcessTraced } from '@backend/common/bull';
import {
  ReviewCycleBatchEventJobData,
  ReviewCycleBatchEventQueueName,
} from '@backend/job_queues/ReviewCycleBatchEventScheduler';
import { OrganizationsService } from '@backend/organizations/organizations.service';
import { SlackNotificationsService } from '@backend/slack/notifications/slack_notifications.service';
import { OnQueueFailed, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';

import { ReviewCycleEventHandler } from './ReviewCycleEventHandler';
import { ReviewCyclesService } from './review-cycles.service';

@Processor(ReviewCycleBatchEventQueueName)
export class ReviewCycleBatchEventWorker {
  private readonly logger = new Logger(ReviewCycleBatchEventWorker.name);

  constructor(
    private readonly reviewCyclesService: ReviewCyclesService,
    private readonly slackNotificationsService: SlackNotificationsService,
    private readonly handler: ReviewCycleEventHandler,
    private readonly organizationsService: OrganizationsService,
  ) {}

  @ProcessTraced()
  async process(job: Job<ReviewCycleBatchEventJobData>) {
    this.logger.log(`Processing job: ${JSON.stringify(job.data)}`);
    const batch = await this.reviewCyclesService.getBatchEvent(
      job.data.reviewCycleBatchEventToken,
      job.data.organizationToken,
    );
    if (!batch) {
      this.logger.log(
        `Skipping job with missing batch: ${JSON.stringify(job.data)}`,
      );
      return;
    }

    const reviewCycle = await this.reviewCyclesService.findOne({
      where: {
        token: batch.reviewCycleToken,
        organizationToken: batch.organizationToken,
      },
    });
    const cycleName = reviewCycle?.name ?? batch.reviewCycleToken;
    const organization = await this.organizationsService.getByToken(
      batch.organizationToken,
    );
    const orgName = organization?.name ?? batch.organizationToken;

    for (let i = 0; i < batch.events.length; i++) {
      const handled = await this.handler.handle(
        batch.events[i],
        batch.reviewCycleToken,
        batch.organizationToken,
      );

      if (!handled) {
        const run = batch.events.slice(0, i).join(', ');
        const skipped = batch.events.slice(i).join(', ');
        await this.slackNotificationsService.sendInternalNotification(
          `🚨 Failed to run batch events for cycle \`${cycleName}\` (\`${batch.reviewCycleToken}\`) on \`${orgName}\` (\`${batch.organizationToken}\`).\nRun: ${run}\nSkipped: ${skipped}\nTHIS BATCH WILL NOT RE-RUN. VALIDATE AND FIX CYCLE AS NEEDED.`,
        );

        return;
      }
    }

    const run = batch.events.map((e) => `\`${e}\``).join(', ');
    await this.slackNotificationsService.sendInternalNotification(
      `*Review Cycle Automation*
Organization: \`${orgName}\` (\`${batch.organizationToken}\`) Cycle: \`${cycleName}\` (\`${batch.reviewCycleToken}\`)
RAN: ${run}
`,
    );
  }

  @OnQueueFailed()
  async handleFailure(job: Job, error: Error) {
    this.logger.error(`Job failed: ${job.id}`);
    this.logger.error(error, error.stack, job);
    await this.slackNotificationsService.sendInternalNotification(
      `🚨 Failed to process review cycle event: ${JSON.stringify(job.data)}`,
    );
  }
}
