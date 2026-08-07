import { ProcessTraced } from '@backend/common/bull';
import { ImpactsService } from '@backend/impacts/impacts.service';
import {
  CreateJournalAgendaItemJobData,
  CreateJournalAgendaItemQueueName,
} from '@backend/job_queues/CreateJournalAgendaItemEventScheduler';
import { SlackNotificationsService } from '@backend/slack/notifications/slack_notifications.service';
import { OnQueueFailed, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';

import { OneOnOnesService } from './one-on-ones.service';

@Processor(CreateJournalAgendaItemQueueName)
export class CreateJournalAgendaItemEventWorker {
  private readonly logger = new Logger(CreateJournalAgendaItemEventWorker.name);

  constructor(
    private readonly slackNotificationsService: SlackNotificationsService,
    private readonly impactsService: ImpactsService,
    private readonly oneOnOnesService: OneOnOnesService,
  ) {}

  @ProcessTraced()
  async process(job: Job<CreateJournalAgendaItemJobData>) {
    this.logger.log(`Processing job: ${JSON.stringify(job.data)}`);
    const entry = await this.impactsService.getByToken(job.data.token);
    await this.oneOnOnesService.handleNewJournalCreated(entry);
  }

  @OnQueueFailed()
  async handleFailure(job: Job, error: Error) {
    this.logger.error(`Job failed: ${job.id}`);
    this.logger.error(error);
    await this.slackNotificationsService.sendInternalNotification(
      `🚨 Failed to process CreateJournalAgendaItem event: ${JSON.stringify(
        job.data,
      )}`,
    );
  }
}
