import { ProcessTraced } from '@backend/common/bull';
import { OnQueueFailed, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';

import { ChannelFetcher } from './ChannelFetcher';
import {
  RefreshBedrockChannelsJobData,
  RefreshBedrockChannelsQueueName,
} from './RefreshBedrockChannelsScheduler';

@Processor(RefreshBedrockChannelsQueueName)
export class RefreshBedrockChannelsWorker {
  private readonly logger = new Logger(RefreshBedrockChannelsWorker.name);

  constructor(private readonly channelFetcher: ChannelFetcher) {}

  @ProcessTraced()
  async process(job: Job<RefreshBedrockChannelsJobData>) {
    this.logger.log(`Processing job: ${JSON.stringify(job.data)}`);
    const { organizationToken } = job.data;
    await this.channelFetcher.refreshDatabaseCache(organizationToken);
  }

  @OnQueueFailed()
  async handleFailure(job: Job, error: Error) {
    this.logger.error(`Job failed: ${job.id}`);
    this.logger.error(error);
  }
}
