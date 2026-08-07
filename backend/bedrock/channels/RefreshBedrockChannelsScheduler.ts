import { AbstractScheduler } from '@backend/job_queues/AbstractScheduler';
import { InjectQueue } from '@nestjs/bull';
import { Injectable } from '@nestjs/common';
import { OrganizationToken } from '@shared/types';
import { Queue } from 'bull';

export interface RefreshBedrockChannelsJobData {
  organizationToken: OrganizationToken;
}
export const RefreshBedrockChannelsQueueName = 'RefreshBedrockChannels';

@Injectable()
export class RefreshBedrockChannelsScheduler extends AbstractScheduler<RefreshBedrockChannelsJobData> {
  constructor(
    @InjectQueue(RefreshBedrockChannelsQueueName)
    queue: Queue<RefreshBedrockChannelsJobData>,
  ) {
    super(queue);
  }
}
