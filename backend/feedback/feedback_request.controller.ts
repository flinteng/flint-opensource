import { CurrentUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { ISessionUserSnapshot } from '@backend/auth/session_user';
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Put,
  UseGuards,
} from '@nestjs/common';
import { QuestionToken } from '@shared/questions';
import {
  CUSTOMER_USER_ROLES,
  FeedbackRequestToken,
  IDraftResponse,
  IFeedbackRequest,
  isUserToken,
} from '@shared/types';

import { DraftResponseService } from './draft_response.service';
import { FeedbackRequestService } from './feedback_request.service';

@Controller('feedback_requests')
export class FeedbackRequestController {
  constructor(
    private readonly feedbackRequestService: FeedbackRequestService,
    private readonly draftResponsesService: DraftResponseService,
  ) {}

  @Get(':feedbackRequestToken')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  async getRequest(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('feedbackRequestToken') feedbackRequestToken: FeedbackRequestToken,
  ): Promise<IFeedbackRequest> {
    const feedbackRequest = await this.feedbackRequestService.getByToken(
      feedbackRequestToken,
    );
    if (!feedbackRequest) {
      throw new NotFoundException();
    }
    const isVisible = await this.feedbackRequestService.isVisible(
      currentUser,
      feedbackRequest,
    );
    if (!isVisible) {
      throw new NotFoundException();
    }
    if (!isUserToken(feedbackRequest.receiverToken)) {
      throw new BadRequestException();
    }
    return feedbackRequest;
  }

  @Get(':feedbackRequestToken/draft_responses')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  async draftResponses(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('feedbackRequestToken') feedbackRequestToken: FeedbackRequestToken,
  ): Promise<IDraftResponse[]> {
    const [draftResponses] = await this.draftResponsesService.findAndCount({
      where: {
        entityToken: feedbackRequestToken,
        organizationToken: currentUser.organizationToken,
      },
    });
    return draftResponses;
  }

  @Put(':feedbackRequestToken/draft_responses')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  async saveDraftResponse(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('feedbackRequestToken') feedbackRequestToken: FeedbackRequestToken,
    @Body('questionToken') questionToken: QuestionToken,
    @Body('text') text?: string,
    @Body('rating') rating?: number,
  ) {
    await this.draftResponsesService.saveDraftResponse(
      feedbackRequestToken,
      questionToken,
      { text, rating },
      currentUser.organizationToken,
    );
  }
}
