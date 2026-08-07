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
import { PeerReviewToken } from '@shared/review-cycles';
import { FeedbackVisibility } from '@shared/types';
import { sample } from 'lodash';

import { PeerReviewsService } from './peer-reviews.service';

@Controller('peer-reviews-internal')
@UseGuards(InternalGuard, NotProductionGuard)
export class PeerReviewsInternalController {
  constructor(
    private readonly peerReviewsService: PeerReviewsService,
    private readonly usersService: UsersService,
    private readonly feedbackRequestService: FeedbackRequestService,
    private readonly questionSetsService: QuestionSetsService,
  ) {}

  @Post(':peerReviewToken/mockPeersSelected')
  async mockPeersSelected(
    @Param('peerReviewToken') peerReviewToken: PeerReviewToken,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    const randomUserTokens = await this.usersService.randomUserTokens(
      sample([2, 3, 4]),
      currentUser.organizationToken,
    );
    const peersSelected = await this.usersService.findAllByTokens(
      randomUserTokens,
    );
    await this.peerReviewsService.selectPeers(peerReviewToken, peersSelected);
  }

  @Post(':peerReviewToken/mockPeersApproved')
  async mockPeersApproved(
    @Param('peerReviewToken') peerReviewToken: PeerReviewToken,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    const randomUserTokens = await this.usersService.randomUserTokens(
      sample([2, 3, 4]),
      currentUser.organizationToken,
    );
    const peersSelected = await this.usersService.findAllByTokens(
      randomUserTokens,
    );
    await this.peerReviewsService.approvePeers(peerReviewToken, peersSelected);
  }

  @Post(':peerReviewToken/mockPeerFeedback')
  async mockPeerFeedback(
    @Param('peerReviewToken') peerReviewToken: PeerReviewToken,
  ) {
    const peerReview = await this.peerReviewsService.findOne({
      where: { token: peerReviewToken },
      relations: {
        user: true,
        approvedPeers: true,
      },
    });
    if (!(peerReview?.approvedPeers?.length > 0)) {
      throw new BadRequestException('No approved peers to mock feedback from');
    }

    for (const peer of peerReview.approvedPeers) {
      // randomly skip a peer to simulate partial response rates of ~75%
      if (Math.random() < 0.25) {
        continue;
      }
      const feedbackRequest = await this.feedbackRequestService.findOne({
        where: {
          giverToken: peer.token,
          receiverToken: peerReview.user.token,
          reviewCycleToken: peerReview.reviewCycleToken,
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
        peer,
        feedbackRequest.token,
        responses,
      );
    }
  }
}
