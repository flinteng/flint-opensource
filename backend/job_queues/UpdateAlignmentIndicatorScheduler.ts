import { AbstractScheduler } from '@backend/job_queues/AbstractScheduler';
import { InjectQueue } from '@nestjs/bull';
import { Injectable } from '@nestjs/common';
import { OrganizationToken, UserToken } from '@shared/types';
import { Queue } from 'bull';

export interface UpdateAlignmentIndicatorJobData {
  organizationToken: OrganizationToken;
  userToken: UserToken;
}
export const UpdateAlignmentIndicatorQueueName = 'UpdateAlignmentIndicator';

@Injectable()
export class UpdateAlignmentIndicatorScheduler extends AbstractScheduler<UpdateAlignmentIndicatorJobData> {
  constructor(
    @InjectQueue(UpdateAlignmentIndicatorQueueName)
    queue: Queue<UpdateAlignmentIndicatorJobData>,
  ) {
    super(queue);
  }
}
