import { AbstractScheduler } from '@backend/job_queues/AbstractScheduler';
import { InjectQueue } from '@nestjs/bull';
import { Injectable } from '@nestjs/common';
import { OrganizationToken, UserToken } from '@shared/types';
import { Queue } from 'bull';

export interface InternalNotificationJobData {
  eventType: InternalNotificationType;
  organizationToken?: OrganizationToken;
  userToken?: UserToken;
}

export enum InternalNotificationType {
  USER_ENROLLED,
}

export const InternalNotificationQueueName = 'InternalNotification';

@Injectable()
export class InternalNotificationScheduler extends AbstractScheduler<InternalNotificationJobData> {
  constructor(
    @InjectQueue(InternalNotificationQueueName)
    queue: Queue<InternalNotificationJobData>,
  ) {
    super(queue);
  }
}
