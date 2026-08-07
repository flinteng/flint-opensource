import { ProcessTraced } from '@backend/common/bull';
import {
  ReviewCycleEventJobData,
  ReviewCycleEventQueueName,
} from '@backend/job_queues/ReviewCycleEventScheduler';
import { SlackNotificationsService } from '@backend/slack/notifications/slack_notifications.service';
import { OnQueueFailed, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { exhaustiveCheck } from '@shared/exhaustiveCheck';
import { ReviewCycleEventType, Trigger } from '@shared/review-cycles';
import { Job } from 'bull';

import { ReviewCycleEventHandler } from './ReviewCycleEventHandler';
import { ReviewCyclesService } from './review-cycles.service';

@Processor(ReviewCycleEventQueueName)
export class ReviewCycleEventWorker {
  private readonly logger = new Logger(ReviewCycleEventWorker.name);

  constructor(
    private readonly reviewCyclesService: ReviewCyclesService,
    private readonly slackNotificationsService: SlackNotificationsService,
    private readonly handler: ReviewCycleEventHandler,
  ) {}

  @ProcessTraced()
  async process(job: Job<ReviewCycleEventJobData>) {
    this.logger.log(`Processing job: ${JSON.stringify(job.data)}`);
    const eventType = job.data.eventType;
    switch (eventType) {
      case ReviewCycleEventType.CYCLE_INTRO:
        await this.handleCycleIntro(job.data);
        break;
      case ReviewCycleEventType.START_REVIEW_CYCLE:
      case ReviewCycleEventType.START_PEER_REVIEW_CYCLE:
      case ReviewCycleEventType.START_UPWARD_REVIEW_CYCLE:
      case ReviewCycleEventType.PEER_SELECTION_REMINDER:
      case ReviewCycleEventType.PEER_APPROVAL_REMINDER:
      case ReviewCycleEventType.SEND_PEER_FEEDBACK_REQUESTS:
      case ReviewCycleEventType.SEND_UPWARD_FEEDBACK_REQUESTS:
      case ReviewCycleEventType.FEEDBACK_REQUEST_REMINDER:
      case ReviewCycleEventType.FEEDBACK_REQUEST_DUE_REMINDER:
      case ReviewCycleEventType.FEEDBACK_REQUEST_OVERDUE_REMINDER:
      case ReviewCycleEventType.UPWARD_FEEDBACK_REQUEST_REMINDER:
      case ReviewCycleEventType.UPWARD_FEEDBACK_REQUEST_DUE_REMINDER:
      case ReviewCycleEventType.UPWARD_FEEDBACK_REQUEST_OVERDUE_REMINDER:
        await this.handler.handle(
          job.data.eventType,
          job.data.reviewCycleToken,
          job.data.organizationToken,
        );
        break;
      case ReviewCycleEventType.START_SELF_REVIEWS:
        await this.handleStartSelfReviews(job.data);
        break;
      case ReviewCycleEventType.SELF_REVIEW_REMINDER:
        await this.handleSelfReviewReminder(job.data, 'in-progress');
        break;
      case ReviewCycleEventType.SELF_REVIEW_DUE_REMINDER:
        await this.handleSelfReviewReminder(job.data, 'due');
        break;
      case ReviewCycleEventType.SELF_REVIEW_OVERDUE_REMINDER:
        await this.handleSelfReviewReminder(job.data, 'overdue');
        break;
      case ReviewCycleEventType.START_MANAGER_REVIEWS:
        await this.handleStartManagerReviews(job.data);
        break;
      case ReviewCycleEventType.MANAGER_REVIEW_REMINDER:
        await this.handleManagerReviewReminder(job.data, 'in-progress');
        break;
      case ReviewCycleEventType.MANAGER_REVIEW_DUE_REMINDER:
        await this.handleManagerReviewReminder(job.data, 'due');
        break;
      case ReviewCycleEventType.MANAGER_REVIEW_OVERDUE_REMINDER:
        await this.handleManagerReviewReminder(job.data, 'overdue');
        break;
      case ReviewCycleEventType.RELEASE_REMINDER:
        await this.handleReleaseReminder(job.data);
        break;
      default:
        exhaustiveCheck(eventType);
    }
  }

  @OnQueueFailed()
  async handleFailure(job: Job, error: Error) {
    this.logger.error(`Job failed: ${job.id}`);
    this.logger.error(error);
    await this.slackNotificationsService.sendInternalNotification(
      `🚨 Failed to process review cycle event: ${JSON.stringify(job.data)}`,
    );
  }

  private async handleCycleIntro({
    reviewCycleToken,
    organizationToken,
  }: ReviewCycleEventJobData) {
    await this.reviewCyclesService.sendCycleIntroduction(
      reviewCycleToken,
      organizationToken,
      Trigger.JOB,
    );
  }

  private async handleStartSelfReviews({
    reviewCycleToken,
    organizationToken,
  }: ReviewCycleEventJobData) {
    const result = await this.reviewCyclesService.startSelfReflectionCycle(
      reviewCycleToken,
      organizationToken,
      Trigger.JOB,
    );
    if (!result) {
      await this.slackNotificationsService.sendInternalNotification(
        `🚨 Scheduled self reviews not sent ${organizationToken} / ${reviewCycleToken}. Self reviews may have already been sent out.`,
      );
    }
  }

  private async handleSelfReviewReminder(
    { reviewCycleToken, organizationToken }: ReviewCycleEventJobData,
    timing: 'in-progress' | 'due' | 'overdue',
  ) {
    const result = await this.reviewCyclesService.sendSelfReflectionReminder(
      reviewCycleToken,
      organizationToken,
      timing,
    );
    if (!result) {
      await this.slackNotificationsService.sendInternalNotification(
        `🚨 Scheduled self review reminder (case: ${timing}) not sent for ${organizationToken} / ${reviewCycleToken}. Self reviews may not have been started.`,
      );
    }
  }

  private async handleStartManagerReviews({
    reviewCycleToken,
    organizationToken,
  }: ReviewCycleEventJobData) {
    const result = await this.reviewCyclesService.startManagerReflectionCycle(
      reviewCycleToken,
      organizationToken,
      Trigger.JOB,
    );
    if (!result) {
      await this.slackNotificationsService.sendInternalNotification(
        `🚨 Scheduled manager reviews not sent ${organizationToken} / ${reviewCycleToken}. Managers reviews may have already been sent out.`,
      );
    }
  }

  private async handleManagerReviewReminder(
    { reviewCycleToken, organizationToken }: ReviewCycleEventJobData,
    timing: 'in-progress' | 'due' | 'overdue',
  ) {
    const result = await this.reviewCyclesService.sendManagerReflectionReminder(
      reviewCycleToken,
      organizationToken,
      timing,
    );
    if (!result) {
      await this.slackNotificationsService.sendInternalNotification(
        `🚨 Scheduled manager review reminder (case: ${timing}) not sent for ${organizationToken} / ${reviewCycleToken}. Manager reviews may not have been started or may have been skipped.`,
      );
    }
  }

  private async handleReleaseReminder({
    reviewCycleToken,
    organizationToken,
  }: ReviewCycleEventJobData) {
    const result = await this.reviewCyclesService.sendReleaseReviewsReminder(
      reviewCycleToken,
      organizationToken,
    );

    if (!result) {
      await this.slackNotificationsService.sendInternalNotification(
        `🚨 Scheduled release reminder not sent for ${organizationToken} / ${reviewCycleToken}. Manager reviews may not have been started`,
      );
    }
  }
}
