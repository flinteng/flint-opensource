import { AccessService } from '@backend/access/access.service';
import { ISessionUserSnapshot } from '@backend/auth/session_user';
import { FeedbackService } from '@backend/feedback/feedback.service';
import { QuestionSetsService } from '@backend/question_sets/question_sets.service';
import { ReflectionsService } from '@backend/reflections/reflections.service';
import { UsersService } from '@backend/users/users.service';
import { BadRequestException, Injectable } from '@nestjs/common';
import { ReflectionState } from '@shared/reflections';
import { ReviewCycleToken } from '@shared/review-cycles';
import { FeedbackType, UserRole, UserToken } from '@shared/types';
import MemoryStream from 'memorystream';
import { Readable } from 'stream';

import { exportReviewCycle, exportUpwardFeedback } from './export-review-cycle';
import { ReviewCyclesService } from './review-cycles.service';
import { ReviewsService } from './review.service';

const visibleManagerReviewStates = [
  ReflectionState.COMPLETE,
  ReflectionState.SHARED,
];
const visibleSelfReviewStates = [ReflectionState.SHARED];

@Injectable()
export class ReviewCycleExportService {
  constructor(
    private readonly usersService: UsersService,
    private readonly reflectionsService: ReflectionsService,
    private readonly reviewsService: ReviewsService,
    private readonly reviewCyclesService: ReviewCyclesService,
    private readonly questionSetsService: QuestionSetsService,
    private readonly feedbackService: FeedbackService,
    private readonly accessService: AccessService,
  ) {}

  async generateUpwardFeedbackExport(
    currentUser: ISessionUserSnapshot,
    reviewCycleToken: ReviewCycleToken,
    participantToken: UserToken,
    options: { skipIfEmpty?: boolean } = {},
  ): Promise<IFileInfo> {
    if (currentUser.role !== UserRole.HR_ADMIN) {
      throw new BadRequestException();
    }

    const reviewCycle = await this.reviewCyclesService.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken: currentUser.organizationToken,
        participants: { token: participantToken },
      },
      relations: ['participants'],
    });
    const participant = reviewCycle?.participants.find(
      (u) => u.token === participantToken,
    );
    if (!participant) {
      throw new BadRequestException();
    }

    if (!reviewCycle.upwardReviewQuestionSetToken) {
      throw new BadRequestException();
    }

    const upwardFeedback = await this.feedbackService.findCycleFeedback(
      FeedbackType.UPWARD,
      reviewCycleToken,
      participantToken,
    );

    if (options.skipIfEmpty && upwardFeedback.length === 0) {
      throw new BadRequestException();
    }

    const upwardQuestions = await this.questionSetsService.getSortedQuestions(
      reviewCycle.upwardReviewQuestionSetToken,
    );
    const giverMap = await this.usersService.createUserMap(
      upwardFeedback.map((f) => f.giverToken),
    );

    const exportsFilename = `${participant.name}-${reviewCycle.name}-Upward Feedback.pdf`;
    const stream = new MemoryStream();
    await exportUpwardFeedback(
      reviewCycle,
      participant,
      upwardFeedback,
      upwardQuestions,
      giverMap,
      stream,
    );
    return { name: exportsFilename, stream };
  }

  async generateExport(
    currentUser: ISessionUserSnapshot,
    reviewCycleToken: ReviewCycleToken,
    participantToken: UserToken,
    options: { skipIfEmpty?: boolean } = {},
  ): Promise<IFileInfo> {
    // This method is incredibly sensitive. Adding a redudant verification of
    // the current user's role to ensure that we don't change its access level
    // accidentally.
    if (currentUser.role !== UserRole.HR_ADMIN) {
      throw new BadRequestException();
    }

    let managerReview = await this.reviewsService.getManagerReview(
      reviewCycleToken,
      participantToken,
      { withResponses: true },
    );
    const canViewManagerReview = managerReview
      ? await this.reflectionsService.canViewReflection(
          currentUser,
          managerReview,
        )
      : false;
    if (
      managerReview &&
      (!canViewManagerReview ||
        !visibleManagerReviewStates.includes(managerReview.state))
    ) {
      managerReview = null;
    }

    let selfReview = await this.reviewsService.getSelfReview(
      reviewCycleToken,
      participantToken,
      { withResponses: true },
    );

    const canViewSelfReview = selfReview
      ? await this.reflectionsService.canViewReflection(currentUser, selfReview)
      : false;
    if (
      selfReview &&
      (!canViewSelfReview ||
        !visibleSelfReviewStates.includes(selfReview.state))
    ) {
      selfReview = null;
    }

    let peerFeedback = await this.feedbackService.findCycleFeedback(
      FeedbackType.TEMPLATE,
      reviewCycleToken,
      participantToken,
    );

    const canViewPeerFeedback =
      peerFeedback && peerFeedback.length > 0
        ? await this.accessService.hasUserReadAccess(
            participantToken,
            currentUser.token,
          )
        : false;
    if (!canViewPeerFeedback) {
      peerFeedback = null;
    }

    if (
      options.skipIfEmpty &&
      !managerReview &&
      !selfReview &&
      !peerFeedback?.length
    ) {
      throw new BadRequestException();
    }

    const reviewCycle = await this.reviewCyclesService.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken: currentUser.organizationToken,
        participants: { token: participantToken },
      },
      relations: ['participants'],
    });
    const participant = reviewCycle.participants.find(
      (u) => u.token === participantToken,
    );
    if (!participant) {
      throw new BadRequestException();
    }

    // Long term, we should store the manager for each participant as part of
    // the review cycle. This is currently best effort.
    const manager = managerReview
      ? managerReview.author
      : await this.usersService.getPrimaryManagerOf(participant);
    const exportsFilename = `${participant.name}-${reviewCycle.name}.pdf`;
    const stream = new MemoryStream();
    const managerQuestions = managerReview?.questionSetToken
      ? await this.questionSetsService.getSortedQuestions(
          managerReview.questionSetToken,
        )
      : null;
    const selfQuestionSet = selfReview?.questionSetToken
      ? await this.questionSetsService.getSortedQuestions(
          selfReview.questionSetToken,
        )
      : null;
    const peerQuestionSet =
      peerFeedback && reviewCycle.peerReviewTemplateToken
        ? await this.questionSetsService.getSortedQuestions(
            reviewCycle.peerReviewTemplateToken,
          )
        : null;
    const peerMap = peerFeedback
      ? await this.usersService.createUserMap(
          peerFeedback.map((feedback) => feedback.giverToken),
        )
      : null;
    await exportReviewCycle(
      reviewCycle,
      manager,
      participant,
      managerReview,
      managerQuestions,
      selfReview,
      selfQuestionSet,
      peerFeedback,
      peerQuestionSet,
      peerMap,
      stream,
    );
    return {
      name: exportsFilename,
      stream,
    };
  }
}

export interface IFileInfo {
  name: string;
  stream: Readable;
}
