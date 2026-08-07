import { InjectQueue } from '@nestjs/bull';
import { Injectable } from '@nestjs/common';
import { OneOnOneToken } from '@shared/one-on-one';
import { OrganizationToken } from '@shared/types';
import { Queue } from 'bull';

import { AbstractScheduler } from './AbstractScheduler';

export enum OneOnOneEventType {
  REMINDER = 'REMINDER',
  END = 'END',
}
export interface OneOnOneEventJobData {
  eventType: OneOnOneEventType;
  oneOnOneToken: OneOnOneToken;
  organizationToken: OrganizationToken;
}
export const OneOnOneEventQueueName = 'OneOnOneEvents';

@Injectable()
export class OneOnOneEventScheduler extends AbstractScheduler<OneOnOneEventJobData> {
  constructor(
    @InjectQueue(OneOnOneEventQueueName)
    queue: Queue<OneOnOneEventJobData>,
  ) {
    super(queue);
  }
}
