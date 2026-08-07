import { InjectQueue } from '@nestjs/bull';
import { Injectable } from '@nestjs/common';
import { UserToken } from '@shared/types';
import { Queue } from 'bull';

import { AbstractScheduler } from './AbstractScheduler';

export interface ActivityNotificationJobData {
  userToken: UserToken;
}
export const ActivityNotificationQueueName = 'ActivityNotification';

@Injectable()
export class ActivityNotificationScheduler extends AbstractScheduler<ActivityNotificationJobData> {
  constructor(
    @InjectQueue(ActivityNotificationQueueName)
    queue: Queue<ActivityNotificationJobData>,
  ) {
    super(queue);
  }
}
