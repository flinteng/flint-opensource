import { InjectQueue } from '@nestjs/bull';
import { Injectable } from '@nestjs/common';
import { ReviewCycleBatchEventToken } from '@shared/review-cycles';
import { OrganizationToken } from '@shared/types';
import { Queue } from 'bull';

import { AbstractScheduler } from './AbstractScheduler';

export interface ReviewCycleBatchEventJobData {
  reviewCycleBatchEventToken: ReviewCycleBatchEventToken;
  organizationToken: OrganizationToken;
}
export const ReviewCycleBatchEventQueueName = 'ReviewCycleBatchEvent';

@Injectable()
export class ReviewCycleBatchEventScheduler extends AbstractScheduler<ReviewCycleBatchEventJobData> {
  constructor(
    @InjectQueue(ReviewCycleBatchEventQueueName)
    queue: Queue<ReviewCycleBatchEventJobData>,
  ) {
    super(queue);
  }
}
