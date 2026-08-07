import { ISessionUserSnapshot } from '@backend/auth/session_user';
import { FeaturesService } from '@backend/features/features.service';
import { FeedbackService } from '@backend/feedback/feedback.service';
import { FeedbackRequestService } from '@backend/feedback/feedback_request.service';
import { ReviewCycle } from '@backend/review-cycles/review-cycle.entity';
import { UsersService } from '@backend/users/users.service';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Feature } from '@shared/features';
import {
  IReviewCycle,
  ReviewCycleToken,
  ShareMode,
  UpwardReviewToken,
} from '@shared/review-cycles';
import {
  FeedbackType,
  FeedbackVisibility,
  IUser,
  OrganizationToken,
  UserToken,
} from '@shared/types';
import { isManagerOf } from '@shared/users';
import { FindManyOptions, FindOneOptions, Repository } from 'typeorm';

import { UpwardReview } from './upward-review.entity';

@Injectable()
export class UpwardReviewsService {
  private readonly logger = new Logger(UpwardReviewsService.name);

  constructor(
    @InjectRepository(UpwardReview)
    private readonly upwardReviews: Repository<UpwardReview>,
    private readonly usersService: UsersService,
    private readonly feedbackRequestService: FeedbackRequestService,
    private readonly feedbackService: FeedbackService,
    private readonly featuresService: FeaturesService,
  ) {}

  // returns true if the upward review was deleted or doesn't exist.
  async delete(
    organizationToken: OrganizationToken,
    reviewCycleToken: ReviewCycleToken,
    userToken: UserToken,
  ): Promise<boolean> {
    const upwardReview = await this.upwardReviews.findOne({
      where: {
        reviewCycleToken,
        organizationToken,
        user: { token: userToken },
      },
      relations: {
        user: true,
        approvedReports: true,
      },
    });
    if (!upwardReview) {
      return true;
    }
    if (upwardReview.feedbackRequestedDate) {
      return false;
    }
    await this.upwardReviews.softRemove(upwardReview);
    return true;
  }

  async createNewReview(userToken: UserToken, reviewCycle?: ReviewCycle) {
    const user = await this.usersService.getByToken(userToken);

    // Ensure we are collecting upward feedback without a manager, or the user has a manager.
    const enableUpwardFeedbackWithoutManager =
      await this.featuresService.booleanValue(
        Feature.ENABLE_UPWARD_FEEDBACK_WITHOUT_MANAGER,
        user.organizationToken,
      );
    const manager = await this.usersService.getPrimaryManagerOf(user);
    if (!enableUpwardFeedbackWithoutManager) {
      if (!manager) {
        return;
      }
    }

    const reports = await this.usersService.getReports(
      userToken,
      user.organizationToken,
    );
    if (!reports || reports.length === 0) {
      return;
    }

    const participatingReports = reports.filter((report) => {
      return !!reviewCycle.participants.find(
        (participant) => participant.token === report.token,
      );
    });
    const shareMode =
      reviewCycle?.upwardReviewShareMode ?? ShareMode.NOT_SHARED;
    const token = UpwardReview.generateToken();
    await this.upwardReviews.save({
      token,
      user,
      reviewCycle,
      organizationToken: user.organizationToken,
      approvedReports: participatingReports,
      manager,
      shareMode,
    });
    return token;
  }

  async addReports(
    reviewCycleToken: ReviewCycleToken,
    newParticipants: IUser[],
  ) {
    const updatedUpwardReviewTokens = [];
    for (const participant of newParticipants) {
      const manager = await this.usersService.getPrimaryManagerOf(participant);
      if (!manager) {
        continue;
      }
      const upwardReview = await this.upwardReviews.findOne({
        where: {
          reviewCycleToken,
          organizationToken: manager.organizationToken,
          user: { token: manager.token },
        },
        relations: {
          user: true,
          approvedReports: true,
        },
      });
      if (!upwardReview) {
        continue;
      }

      // Add the new participant if they aren't already included in the upward review.
      if (!upwardReview.approvedReports.includes(participant)) {
        upwardReview.approvedReports.push(participant);
        await this.upwardReviews.save(upwardReview);
        updatedUpwardReviewTokens.push(upwardReview.token);
      }
    }
    return updatedUpwardReviewTokens;
  }

  async approveReports(
    upwardReviewToken: UpwardReviewToken,
    reportsApproved: IUser[],
    sessionUser?: ISessionUserSnapshot,
  ) {
    const upwardReview = await this.upwardReviews.findOne({
      where: {
        token: upwardReviewToken,
      },
      relations: { user: true, reviewCycle: true },
    });
    if (sessionUser && !isManagerOf(upwardReview.user, sessionUser.token)) {
      throw new BadRequestException();
    }

    upwardReview.reportsApprovedDate = new Date();
    // remove upward review user if accidentally added to approved reports list
    upwardReview.approvedReports = reportsApproved.filter(
      (report) => report.token !== upwardReview.user.token,
    );
    await this.upwardReviews.save(upwardReview);
    return upwardReview;
  }

  find(options: FindManyOptions<UpwardReview>) {
    return this.upwardReviews.find(options);
  }

  findOne(options: FindOneOptions<UpwardReview>) {
    return this.upwardReviews.findOne(options);
  }

  findAndCount(options: FindManyOptions<UpwardReview>) {
    return this.upwardReviews.findAndCount(options);
  }

  count(options: FindManyOptions<UpwardReview>) {
    return this.upwardReviews.count(options);
  }

  async requestUpwardFeedback(reviewCycle: IReviewCycle) {
    // do not allow sending feedback requests more than once
    if (reviewCycle.upwardReviewFeedbackRequested) {
      throw new BadRequestException();
    }

    const upwardReviews = await this.upwardReviews.find({
      where: {
        reviewCycleToken: reviewCycle.token,
      },
      relations: {
        user: true,
        approvedReports: true,
        manager: true,
      },
    });
    this.logger.log(
      `Requesting feedback for ${upwardReviews.length} upward reviews`,
    );
    for (const upwardReview of upwardReviews) {
      if (!(upwardReview.approvedReports?.length > 0)) {
        this.logger.log(
          `Skipping requesting feedback for ${upwardReview.user.name} since they have no approved reports`,
        );
        continue;
      }
      this.logger.log(
        `Requesting feedback for ${upwardReview.user.name} from ${upwardReview.approvedReports.length} reports`,
      );
      try {
        await this.requestUpwardReviewFeedback(reviewCycle, upwardReview);
      } catch (error) {
        this.logger.error(
          `Failed to request upward review feedback: ${upwardReview.token}`,
        );
        this.logger.error(error.message, error.stack, error.context);
      }
    }
  }

  // Added to support sending an additional upward feedback review after a cycle has started.
  async requestUpwardFeedbackUnsafe(
    reviewCycle: ReviewCycle,
    upwardReviewToken: UpwardReviewToken,
    newReports?: IUser[],
  ) {
    const upwardReview = await this.upwardReviews.findOne({
      where: {
        token: upwardReviewToken,
        reviewCycleToken: reviewCycle.token,
      },
      relations: {
        user: true,
        approvedReports: true,
        manager: true,
      },
    });

    await this.requestUpwardReviewFeedback(
      reviewCycle,
      upwardReview,
      newReports,
    );
  }

  private async requestUpwardReviewFeedback(
    reviewCycle: ReviewCycle,
    upwardReview: UpwardReview,
    newReports?: IUser[],
  ) {
    const reports =
      newReports?.filter((report) =>
        upwardReview.approvedReports.some(
          (u: IUser) => u.token === report.token,
        ),
      ) ?? upwardReview.approvedReports;
    const questionSetToken = reviewCycle.upwardReviewQuestionSetToken;
    for (const report of reports) {
      await this.feedbackRequestService.requestFeedback({
        attrs: {
          organizationToken: upwardReview.organizationToken,
          giverToken: report.token,
          requesterToken: upwardReview.manager?.token,
          receiverToken: upwardReview.user.token,
          visibility: FeedbackVisibility.MANAGER_ONLY,
          type: FeedbackType.UPWARD,
          questionSetToken,
          reviewCycleToken: upwardReview.reviewCycleToken,
        },
        notify: true,
        dueDate: reviewCycle.upwardFeedbackEndDate,
      });
    }
    if (!upwardReview.feedbackRequestedDate) {
      upwardReview.feedbackRequestedDate = new Date();
      await this.upwardReviews.save(upwardReview);
    }
  }

  // Returns true if the feedback was released, false if it was already released.
  async releaseUpwardFeedback(
    reviewCycleToken: ReviewCycleToken,
    receiverToken: UserToken,
  ): Promise<boolean> {
    const upwardReview = await this.upwardReviews.findOne({
      where: {
        reviewCycleToken,
        user: {
          token: receiverToken,
        },
      },
    });
    if (!upwardReview) {
      return false;
    }

    if (upwardReview.feedbackReleasedDate) {
      return false;
    }

    if (upwardReview.shareMode !== ShareMode.SHARED) {
      return false;
    }

    await this.feedbackService.updateVisibility(
      {
        reviewCycleToken,
        receiverToken,
        type: FeedbackType.UPWARD,
      },
      FeedbackVisibility.RECEIVER_MANAGER,
    );
    upwardReview.feedbackReleasedDate = new Date();
    await this.upwardReviews.save(upwardReview);
    return true;
  }
}
