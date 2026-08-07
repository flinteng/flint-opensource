import { CurrentUser } from '@backend/auth/current-user.decorator';
import { InternalGuard } from '@backend/auth/internal_guard';
import { NotProductionGuard } from '@backend/auth/not_production_guard';
import { ISessionUserSnapshot } from '@backend/auth/session_user';
import { mockTemplateResponses } from '@backend/common/mockTemplateResponses';
import { FeedbackRequestService } from '@backend/feedback/feedback_request.service';
import { QuestionSetsService } from '@backend/question_sets/question_sets.service';
import { UsersService } from '@backend/users/users.service';
import {
  BadRequestException,
  Controller,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { UpwardReviewToken } from '@shared/review-cycles';
import { FeedbackVisibility } from '@shared/types';
import { sample } from 'lodash';

import { UpwardReviewsService } from './upward-reviews.service';

@Controller('upward-reviews-internal')
@UseGuards(InternalGuard, NotProductionGuard)
export class UpwardReviewsInternalController {
  constructor(
    private readonly upwardReviewsService: UpwardReviewsService,
    private readonly usersService: UsersService,
    private readonly feedbackRequestService: FeedbackRequestService,
    private readonly questionSetsService: QuestionSetsService,
  ) {}

  @Post(':upwardReviewToken/mockReportsApproved')
  async mockUpwardReviewReportsApproved(
    @Param('upwardReviewToken') upwardReviewToken: UpwardReviewToken,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    const randomUserTokens = await this.usersService.randomUserTokens(
      sample([2, 3, 4]),
      currentUser.organizationToken,
    );
    const peersSelected = await this.usersService.findAllByTokens(
      randomUserTokens,
    );
    await this.upwardReviewsService.approveReports(
      upwardReviewToken,
      peersSelected,
    );
  }

  @Post(':upwardReviewToken/mockUpwardFeedback')
  async mockUpwardReviewFeedback(
    @Param('upwardReviewToken') upwardReviewToken: UpwardReviewToken,
  ) {
    const upwardReview = await this.upwardReviewsService.findOne({
      where: { token: upwardReviewToken },
      relations: {
        user: true,
        approvedReports: true,
      },
    });
    if (!(upwardReview?.approvedReports?.length > 0)) {
      throw new BadRequestException('No approved peers to mock feedback from');
    }

    for (const report of upwardReview.approvedReports) {
      // randomly skip a report to simulate partial response rates of ~75%
      if (Math.random() < 0.25) {
        continue;
      }
      const feedbackRequest = await this.feedbackRequestService.findOne({
        where: {
          giverToken: report.token,
          receiverToken: upwardReview.user.token,
          reviewCycleToken: upwardReview.reviewCycleToken,
        },
      });
      const questionSet = await this.questionSetsService.getByToken(
        feedbackRequest.questionSetToken,
      );
      const responses = mockTemplateResponses(
        questionSet,
        FeedbackVisibility.MANAGER_ONLY,
      );
      await this.feedbackRequestService.giveRequestedFeedback(
        report,
        feedbackRequest.token,
        responses,
      );
    }
  }
}
