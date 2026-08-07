import { ProcessTraced } from '@backend/common/bull';
import {
  CreateJournalEntryJobData,
  CreateJournalEntryQueueName,
} from '@backend/job_queues/CreateJournalEntryScheduler';
import { OnQueueFailed, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';

import { ImpactsService } from './impacts.service';

@Processor(CreateJournalEntryQueueName)
export class CreateJournalEntryWorker {
  private readonly logger = new Logger(CreateJournalEntryWorker.name);

  constructor(private readonly impactsService: ImpactsService) {}

  @ProcessTraced()
  async process(job: Job<CreateJournalEntryJobData>) {
    const { userToken, impact, silent } = job.data;

    await this.impactsService.insert({
      userToken,
      collaboratorTokens: [],
      impactAttributes: impact,
      silent,
    });
  }

  @OnQueueFailed()
  async handleFailure(job: Job, error: Error) {
    this.logger.error(`Job failed: ${job.id}`);
    this.logger.error(error);
    this.logger.error(error.stack);
  }
}
