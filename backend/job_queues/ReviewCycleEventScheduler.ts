import { InjectQueue } from '@nestjs/bull';
import { Injectable } from '@nestjs/common';
import { ReviewCycleEventType, ReviewCycleToken } from '@shared/review-cycles';
import { OrganizationToken } from '@shared/types';
import { Queue } from 'bull';

import { AbstractScheduler } from './AbstractScheduler';

export interface ReviewCycleEventJobData {
  eventType: ReviewCycleEventType;
  reviewCycleToken: ReviewCycleToken;
  organizationToken: OrganizationToken;
}
export const ReviewCycleEventQueueName = 'ReviewCycleEvent';

@Injectable()
export class ReviewCycleEventScheduler extends AbstractScheduler<ReviewCycleEventJobData> {
  constructor(
    @InjectQueue(ReviewCycleEventQueueName)
    queue: Queue<ReviewCycleEventJobData>,
  ) {
    super(queue);
  }
}
