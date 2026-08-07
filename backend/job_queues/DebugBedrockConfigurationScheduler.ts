import { AbstractScheduler } from '@backend/job_queues/AbstractScheduler';
import { InjectQueue } from '@nestjs/bull';
import { Injectable } from '@nestjs/common';
import { OrganizationToken } from '@shared/types';
import { Queue } from 'bull';

export interface DebugBedrockConfigurationJobData {
  organizationToken: OrganizationToken;
  startDate: Date | string;
  endDate: Date | string;
}

export const DebugBedrockConfigurationQueueName = 'DebugBedrockConfiguration';

@Injectable()
export class DebugBedrockConfigurationScheduler extends AbstractScheduler<DebugBedrockConfigurationJobData> {
  constructor(
    @InjectQueue(DebugBedrockConfigurationQueueName)
    queue: Queue<DebugBedrockConfigurationJobData>,
  ) {
    super(queue);
  }
}
