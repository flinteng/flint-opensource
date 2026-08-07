import { SlackNotificationsService } from '@backend/slack/notifications/slack_notifications.service';
import { Injectable } from '@nestjs/common';
import { exhaustiveCheck } from '@shared/exhaustiveCheck';
import {
  ReviewCycleEventType,
  ReviewCycleToken,
  Trigger,
} from '@shared/review-cycles';
import { OrganizationToken } from '@shared/types';

import { ReviewCyclesService } from './review-cycles.service';

@Injectable()
export class ReviewCycleEventHandler {
  constructor(
    private readonly reviewCyclesService: ReviewCyclesService,
    private readonly slackNotificationsService: SlackNotificationsService,
  ) {}

  // Returns whether the event was handled successfully.
  async handle(
    eventType: ReviewCycleEventType,
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
  ): Promise<boolean> {
    switch (eventType) {
      case ReviewCycleEventType.START_REVIEW_CYCLE:
        return await this.handleStartReviewCycle(
          reviewCycleToken,
          organizationToken,
        );
      case ReviewCycleEventType.CYCLE_INTRO:
        return await this.handleCycleIntro(reviewCycleToken, organizationToken);
      case ReviewCycleEventType.START_PEER_REVIEW_CYCLE:
        return await this.handleStartPeerReviewCycle(
          reviewCycleToken,
          organizationToken,
        );
      case ReviewCycleEventType.START_UPWARD_REVIEW_CYCLE:
        return await this.handleStartUpwardFeedbackCycle(
          reviewCycleToken,
          organizationToken,
        );
      case ReviewCycleEventType.PEER_SELECTION_REMINDER:
        return await this.handlePeerSelectionReminder(
          reviewCycleToken,
          organizationToken,
        );
      case ReviewCycleEventType.PEER_APPROVAL_REMINDER:
        return await this.handlePeerApprovalReminder(
          reviewCycleToken,
          organizationToken,
        );
      case ReviewCycleEventType.SEND_PEER_FEEDBACK_REQUESTS:
        return await this.handleSendPeerFeedbackRequests(
          reviewCycleToken,
          organizationToken,
        );
      case ReviewCycleEventType.FEEDBACK_REQUEST_REMINDER:
        return await this.handleFeedbackRequestReminder(
          reviewCycleToken,
          organizationToken,
          'in-progress',
        );
      case ReviewCycleEventType.FEEDBACK_REQUEST_DUE_REMINDER:
        return await this.handleFeedbackRequestReminder(
          reviewCycleToken,
          organizationToken,
          'due',
        );
      case ReviewCycleEventType.FEEDBACK_REQUEST_OVERDUE_REMINDER:
        return await this.handleFeedbackRequestReminder(
          reviewCycleToken,
          organizationToken,
          'overdue',
        );
      case ReviewCycleEventType.SEND_UPWARD_FEEDBACK_REQUESTS:
        return await this.handleSendUpwardFeedbackRequests(
          reviewCycleToken,
          organizationToken,
        );
      case ReviewCycleEventType.UPWARD_FEEDBACK_REQUEST_REMINDER:
        return await this.handleUpwardFeedbackRequestReminder(
          reviewCycleToken,
          organizationToken,
          'in-progress',
        );
      case ReviewCycleEventType.UPWARD_FEEDBACK_REQUEST_DUE_REMINDER:
        return await this.handleUpwardFeedbackRequestReminder(
          reviewCycleToken,
          organizationToken,
          'due',
        );
      case ReviewCycleEventType.UPWARD_FEEDBACK_REQUEST_OVERDUE_REMINDER:
        return await this.handleUpwardFeedbackRequestReminder(
          reviewCycleToken,
          organizationToken,
          'overdue',
        );
      case ReviewCycleEventType.START_SELF_REVIEWS:
        return await this.handleStartSelfReviews(
          reviewCycleToken,
          organizationToken,
        );
      case ReviewCycleEventType.SELF_REVIEW_REMINDER:
        return await this.handleSelfReviewReminder(
          reviewCycleToken,
          organizationToken,
          'in-progress',
        );
      case ReviewCycleEventType.SELF_REVIEW_DUE_REMINDER:
        return await this.handleSelfReviewReminder(
          reviewCycleToken,
          organizationToken,
          'due',
        );
      case ReviewCycleEventType.SELF_REVIEW_OVERDUE_REMINDER:
        return await this.handleSelfReviewReminder(
          reviewCycleToken,
          organizationToken,
          'overdue',
        );
      case ReviewCycleEventType.START_MANAGER_REVIEWS:
        return await this.handleStartManagerReviews(
          reviewCycleToken,
          organizationToken,
        );
      case ReviewCycleEventType.MANAGER_REVIEW_REMINDER:
        return await this.handleManagerReviewReminder(
          reviewCycleToken,
          organizationToken,
          'in-progress',
        );
      case ReviewCycleEventType.MANAGER_REVIEW_DUE_REMINDER:
        return await this.handleManagerReviewReminder(
          reviewCycleToken,
          organizationToken,
          'due',
        );
      case ReviewCycleEventType.MANAGER_REVIEW_OVERDUE_REMINDER:
        return await this.handleManagerReviewReminder(
          reviewCycleToken,
          organizationToken,
          'overdue',
        );
      case ReviewCycleEventType.RELEASE_REMINDER:
        return await this.handleReleaseReminder(
          reviewCycleToken,
          organizationToken,
        );
      default:
        exhaustiveCheck(eventType);
    }
  }

  private async handleStartReviewCycle(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
  ): Promise<boolean> {
    const result = await this.reviewCyclesService.startReviewCycle(
      reviewCycleToken,
      organizationToken,
      Trigger.JOB,
    );
    if (!result) {
      await this.slackNotificationsService.sendInternalNotification(
        `🚨 Review cycle not started ${organizationToken} / ${reviewCycleToken}. Cycle may have already been started`,
      );
    }
    return result;
  }

  private async handleCycleIntro(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
  ): Promise<boolean> {
    const result = await this.reviewCyclesService.sendCycleIntroduction(
      reviewCycleToken,
      organizationToken,
      Trigger.JOB,
    );
    if (!result) {
      await this.slackNotificationsService.sendInternalNotification(
        `🚨 Cycle introduction not sent ${organizationToken} / ${reviewCycleToken}. Cycle may not have been started`,
      );
    }
    return result;
  }

  private async handleStartPeerReviewCycle(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
  ): Promise<boolean> {
    const result = await this.reviewCyclesService.startPeerReviewCycle(
      reviewCycleToken,
      organizationToken,
      Trigger.JOB,
    );
    if (!result) {
      await this.slackNotificationsService.sendInternalNotification(
        `🚨 Scheduled peer review cycle not started ${organizationToken} / ${reviewCycleToken}. Peer reviews may have already started.`,
      );
    }
    return result;
  }

  private async handleStartUpwardFeedbackCycle(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
  ): Promise<boolean> {
    const result = await this.reviewCyclesService.startUpwardReviewCycle(
      reviewCycleToken,
      organizationToken,
      Trigger.JOB,
    );
    if (!result) {
      await this.slackNotificationsService.sendInternalNotification(
        `🚨 Scheduled upward review cycle not started ${organizationToken} / ${reviewCycleToken}. Upward feedback cylcle may have already started.`,
      );
    }
    return result;
  }

  private async handlePeerSelectionReminder(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
  ): Promise<boolean> {
    const result = await this.reviewCyclesService.sendPeerSelectionReminders(
      reviewCycleToken,
      organizationToken,
    );

    if (!result) {
      await this.slackNotificationsService.sendInternalNotification(
        `🚨 Scheduled peer selection reminder not sent for ${organizationToken} / ${reviewCycleToken}. Peer review cycle may not have been started.`,
      );
    }
    return result;
  }

  private async handlePeerApprovalReminder(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
  ): Promise<boolean> {
    const result = await this.reviewCyclesService.sendPeerApprovalReminders(
      reviewCycleToken,
      organizationToken,
    );

    if (!result) {
      await this.slackNotificationsService.sendInternalNotification(
        `🚨 Scheduled peer approval reminder not sent for ${organizationToken} / ${reviewCycleToken}. Peer review cycle may not have been started.`,
      );
    }
    return result;
  }

  private async handleSendPeerFeedbackRequests(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
  ): Promise<boolean> {
    const result =
      await this.reviewCyclesService.sendPeerReviewFeedbackRequests(
        reviewCycleToken,
        organizationToken,
        Trigger.JOB,
      );
    if (!result) {
      await this.slackNotificationsService.sendInternalNotification(
        `🚨 Scheduled peer feedback requests not sent ${organizationToken} / ${reviewCycleToken}. Peer review cycle may not have been started.`,
      );
    }
    return result;
  }

  private async handleSendUpwardFeedbackRequests(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
  ): Promise<boolean> {
    const result =
      await this.reviewCyclesService.sendUpwardReviewFeedbackRequests(
        reviewCycleToken,
        organizationToken,
        Trigger.JOB,
      );
    if (!result) {
      await this.slackNotificationsService.sendInternalNotification(
        `🚨 Scheduled upward feedback requests not sent ${organizationToken} / ${reviewCycleToken}. Requests may have already been sent.`,
      );
    }
    return result;
  }

  private async handleFeedbackRequestReminder(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
    timing: 'in-progress' | 'due' | 'overdue',
  ): Promise<boolean> {
    const result =
      await this.reviewCyclesService.sendPeerFeedbackRequestReminders(
        reviewCycleToken,
        organizationToken,
        timing,
      );
    if (!result) {
      await this.slackNotificationsService.sendInternalNotification(
        `🚨 Scheduled peer feedback request reminder (case: ${timing}) not sent for ${organizationToken} / ${reviewCycleToken}. Feedback requests may not have been sent before reminder.`,
      );
    }
    return result;
  }

  private async handleUpwardFeedbackRequestReminder(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
    timing: 'in-progress' | 'due' | 'overdue',
  ): Promise<boolean> {
    const result =
      await this.reviewCyclesService.sendUpwardFeedbackRequestReminders(
        reviewCycleToken,
        organizationToken,
        timing,
      );
    if (!result) {
      await this.slackNotificationsService.sendInternalNotification(
        `🚨 Scheduled upward feedback request reminder (case: ${timing}) not sent for ${organizationToken} / ${reviewCycleToken}. Feedback requests may not have been sent before reminder.`,
      );
    }
    return result;
  }

  private async handleStartSelfReviews(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
  ): Promise<boolean> {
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
    return result;
  }

  private async handleSelfReviewReminder(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
    timing: 'in-progress' | 'due' | 'overdue',
  ): Promise<boolean> {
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
    return result;
  }

  private async handleStartManagerReviews(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
  ): Promise<boolean> {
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
    return result;
  }

  private async handleManagerReviewReminder(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
    timing: 'in-progress' | 'due' | 'overdue',
  ): Promise<boolean> {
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
    return result;
  }

  private async handleReleaseReminder(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
  ): Promise<boolean> {
    const result = await this.reviewCyclesService.sendReleaseReviewsReminder(
      reviewCycleToken,
      organizationToken,
    );

    if (!result) {
      await this.slackNotificationsService.sendInternalNotification(
        `🚨 Scheduled release reminder not sent for ${organizationToken} / ${reviewCycleToken}. Manager reviews may not have been started`,
      );
    }
    return result;
  }
}
