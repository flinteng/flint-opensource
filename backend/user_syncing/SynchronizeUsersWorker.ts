import { ProcessTraced } from '@backend/common/bull';
import {
  SynchronizeUsersJobData,
  SynchronizeUsersQueueName,
} from '@backend/job_queues/SynchronizeUsersScheduler';
import { OnQueueFailed, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';

import { UserSyncingService } from './user_syncing.service';

@Processor(SynchronizeUsersQueueName)
export class SynchronizeUsersWorker {
  private readonly logger = new Logger(SynchronizeUsersWorker.name);

  constructor(private readonly userSyncingService: UserSyncingService) {}

  @ProcessTraced()
  async process(job: Job<SynchronizeUsersJobData>) {
    await this.userSyncingService.synchronizeUsers(job.data.organizationToken);
  }

  @OnQueueFailed()
  handleFailure(job: Job, error: Error) {
    this.logger.error(`Job failed: ${job.id}`);
    this.logger.error(error);
  }
}
