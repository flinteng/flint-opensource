import { InjectQueue } from '@nestjs/bull';
import { Injectable } from '@nestjs/common';
import { OrganizationToken } from '@shared/types';
import { Queue } from 'bull';

import { AbstractScheduler } from './AbstractScheduler';

export interface SynchronizeUsersJobData {
  organizationToken: OrganizationToken;
}
export const SynchronizeUsersQueueName = 'SynchronizeUsers';

@Injectable()
export class SynchronizeUsersScheduler extends AbstractScheduler<SynchronizeUsersJobData> {
  constructor(
    @InjectQueue(SynchronizeUsersQueueName)
    syncUsersQueue: Queue<SynchronizeUsersJobData>,
  ) {
    super(syncUsersQueue);
  }
}
