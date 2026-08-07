import { AccessService } from '@backend/access/access.service';
import { CurrentUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import {
  ICustomerUserSnapshot,
  ISessionUserSnapshot,
} from '@backend/auth/session_user';
import { QuestionsService } from '@backend/questions/questions.service';
import { TasksService } from '@backend/tasks/tasks.service';
import { UsersService } from '@backend/users/users.service';
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { UserFeedbackResponse } from '@shared/feedback';
import { QuestionToken } from '@shared/questions';
import { ReviewCycleToken } from '@shared/review-cycles';
import {
  CUSTOMER_USER_ROLES,
  FeedbackReceiverToken,
  FeedbackRequestToken,
  FeedbackToken,
  FeedbackType,
  FeedbackVisibility,
  IFeedback,
  IRecentFeedbackResponse,
  IUser,
  TaskToken,
  UpdateFeedbackResponse,
  UserRole,
  UserToken,
  isUserToken,
} from '@shared/types';
import { isManagerOf } from '@shared/users';
import { Equal } from 'typeorm';

import { FeedbackService } from './feedback.service';
import { FeedbackRequestService } from './feedback_request.service';

@Controller('feedback')
@UseGuards(RolesGuard)
@Roles(...CUSTOMER_USER_ROLES)
export class FeedbackController {
  constructor(
    private readonly userService: UsersService,
    private readonly feedbackService: FeedbackService,
    private readonly usersService: UsersService,
    private readonly tasksService: TasksService,
    private readonly feedbackRequestService: FeedbackRequestService,
    private readonly accessService: AccessService,
    private readonly questionsService: QuestionsService,
  ) {}

  @Post('request')
  async requestFeedback(
    @Body('text') text: string,
    @Body('giverToken') giverToken: UserToken,
    @Body('questionToken') questionToken: QuestionToken,
    @Body('visibility') visibility: FeedbackVisibility,
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Body('receiverToken') receiverToken?: UserToken,
  ) {
    const receiver = await this.usersService.getByToken(
      receiverToken ?? currentUser.token,
    );
    if (!receiver || currentUser.role === UserRole.EMPLOYEE) {
      throw new BadRequestException();
    }

    // only a user and their manager can request feedback for them
    if (
      receiver.token !== currentUser.token &&
      !isManagerOf(receiver, currentUser.token)
    ) {
      throw new BadRequestException();
    }

    return await this.feedbackRequestService.requestFeedback({
      attrs: {
        organizationToken: receiver.organizationToken,
        giverToken,
        receiverToken: receiverToken ?? currentUser.token,
        text,
        visibility,
        requesterToken: currentUser.token,
        type: FeedbackType.FEEDBACK,
        questionToken,
      },
      notify: true /* notify */,
    });
  }

  // ======================================================================================
  // Peer and upward requested feedback endpoints
  // ======================================================================================

  @Put('template/:feedbackRequestToken')
  async giveFeedbackResponse(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('feedbackRequestToken') feedbackRequestToken: FeedbackRequestToken,
    @Body() responses: UserFeedbackResponse[],
  ) {
    const feedbackRequest = await this.feedbackRequestService.getByToken(
      feedbackRequestToken,
    );
    if (!feedbackRequest?.task?.token) {
      throw new NotFoundException();
    }
    if (!feedbackRequest.questionSetToken || !responses) {
      throw new BadRequestException();
    }
    if (feedbackRequest.giverToken !== currentUser.token) {
      throw new BadRequestException();
    }

    await this.feedbackRequestService.giveRequestedFeedback(
      currentUser,
      feedbackRequestToken,
      responses,
    );
  }

  // ===========================================
  // Basic feedback endpoints
  // ===========================================
  @Post('basic')
  async giveFeedback(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Body('text') text: string,
    @Body('receiverToken') receiverToken: UserToken,
    @Body('visibility') visibility: FeedbackVisibility,
    @Body('questionToken') questionToken?: QuestionToken,
    @Query('taskToken') taskToken?: TaskToken,
  ) {
    this.assertSameOrganization(currentUser, receiverToken);
    if (!taskToken) {
      if (currentUser.role === UserRole.EMPLOYEE) {
        throw new BadRequestException();
      }

      return await this.feedbackService.giveUnsolicitedFeedback(
        currentUser,
        receiverToken,
        {
          questionToken,
          text,
          visibility,
        },
      );
    } else {
      const task = await this.tasksService.get(taskToken);
      const feedbackRequestToken = task?.feedbackRequests?.[0]?.token;
      if (!feedbackRequestToken) {
        throw new NotFoundException();
      }
      const response = {
        questionToken,
        text,
        visibility,
      };
      return await this.feedbackRequestService.giveRequestedFeedback(
        currentUser,
        feedbackRequestToken,
        [response],
      );
    }
  }

  // ====================================================================
  // Miscellaneous feedback endpoints
  // ====================================================================

  @Get(':userToken/manager/recent')
  async getRecentFeedbackForManager(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('userToken') userToken: UserToken,
    @Query('reviewCycle') reviewCycleToken: ReviewCycleToken,
    @Query('feedbackType') feedbackType?: FeedbackType,
  ): Promise<IRecentFeedbackResponse> {
    const userReportsIntoCurrentUser = await this.userService.userReportsInto(
      userToken,
      currentUser.token,
    );
    if (!userReportsIntoCurrentUser && currentUser.role !== UserRole.HR_ADMIN) {
      throw new NotFoundException();
    }

    return await this.feedbackService.findRecentFeedback(
      currentUser,
      userToken,
      true,
      reviewCycleToken,
      undefined,
      feedbackType,
    );
  }

  // TODO: just call other controller?
  @Patch(':feedbackToken/question')
  async updateBasicFeedback(
    @Param('feedbackToken') feedbackToken: FeedbackToken,
    @Body('text') text: string,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ): Promise<UpdateFeedbackResponse> {
    const feedback = await this.feedbackService.get(feedbackToken);
    if (!feedback) {
      throw new NotFoundException();
    }
    const updatedFeedback = await this.feedbackService.updateResponse(
      feedbackToken,
      currentUser.token,
      null,
      text,
    );

    return {
      feedback: updatedFeedback,
    };
  }

  @Patch(':feedbackToken/question/:questionToken')
  async updateFeedback(
    @Param('feedbackToken') feedbackToken: FeedbackToken,
    @Param('questionToken') questionToken: QuestionToken,
    @Body('text') text: string,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    const feedback = await this.feedbackService.get(feedbackToken);
    if (!feedback) {
      throw new NotFoundException();
    }
    const updatedFeedback = await this.feedbackService.updateResponse(
      feedbackToken,
      currentUser.token,
      questionToken,
      text,
    );

    return {
      feedback: updatedFeedback,
    };
  }

  @Get('recent')
  async getRecentFeedback(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Query('reviewCycle') reviewCycleToken: ReviewCycleToken,
    @Query('limit') limit?: number,
    @Query('userToken') userToken?: UserToken,
  ): Promise<IRecentFeedbackResponse> {
    if (userToken) {
      await this.accessService.assertUserReadAccess(
        userToken,
        currentUser.token,
      );
    }

    const viewingUserToken = userToken ?? currentUser.token;
    const received = await this.feedbackService.findRecentFeedback(
      currentUser,
      viewingUserToken,
      true,
      reviewCycleToken,
      limit,
    );
    const given = await this.feedbackService.findRecentFeedback(
      currentUser,
      viewingUserToken,
      false,
      reviewCycleToken,
      limit,
    );

    // Filter out any feedback that the current user can't access
    const filteredFeedbackGiven = [];
    for (const feedback of given.given) {
      const canAccess = await this.canAccess(
        currentUser,
        feedback.receiverToken,
        feedback,
      );
      if (canAccess) filteredFeedbackGiven.push(feedback);
    }

    return {
      given: filteredFeedbackGiven,
      feedback: received.feedback,
      userMap: {
        ...given.userMap,
        ...received.userMap,
      },
      userTokenNameMap: {
        ...given.userTokenNameMap,
        ...received.userTokenNameMap,
      },
      reactionSummaryMap: {
        ...given.reactionSummaryMap,
        ...received.reactionSummaryMap,
      },
    };
  }

  @Get(':feedbackToken')
  async getFeedback(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('feedbackToken') feedbackToken: FeedbackToken,
  ) {
    const feedback = await this.feedbackService.findOne({
      where: {
        token: Equal(feedbackToken),
        organizationToken: Equal(currentUser.organizationToken),
      },
      relations: {
        feedbackRequest: true,
        responses: true,
        impact: true,
      },
    });
    const giver = await this.userService.getOrganizationUser(
      feedback.giverToken,
      feedback.organizationToken,
      { withTeam: true },
    );
    const receiver = isUserToken(feedback.receiverToken)
      ? await this.userService.getOrganizationUser(
          feedback.receiverToken,
          feedback.organizationToken,
          { withTeam: true },
        )
      : undefined;
    const requester = feedback.feedbackRequest?.requesterToken
      ? await this.userService.getOrganizationUser(
          feedback.feedbackRequest?.requesterToken,
          feedback.organizationToken,
          { withTeam: true },
        )
      : undefined;

    if (currentUser && receiver) {
      const access = await this.canAccess(
        currentUser,
        receiver.token,
        feedback,
      );

      if (!access) {
        throw new NotFoundException();
      }
    }

    await this.questionsService.injectQuestions(feedback.responses);
    return {
      feedback,
      giver,
      receiver,
      requester,
    };
  }

  private async canAccess(
    currentUser: ISessionUserSnapshot,
    receiverToken: UserToken,
    feedback: IFeedback,
  ): Promise<boolean> {
    if (currentUser.role == UserRole.HR_ADMIN) {
      return true;
    }
    if (currentUser.token == feedback.giverToken) {
      return true;
    }

    const isCurrentUserReceiver = currentUser.token === feedback.receiverToken;
    if (isCurrentUserReceiver) {
      return (
        feedback.visibility == FeedbackVisibility.RECEIVER_ONLY ||
        feedback.visibility == FeedbackVisibility.RECEIVER_MANAGER ||
        feedback.visibility == FeedbackVisibility.SYSTEM ||
        feedback.visibility == FeedbackVisibility.PUBLIC
      );
    }
    const userReportsIntoCurrentUser = await this.userService.userReportsInto(
      receiverToken,
      currentUser.token,
    );
    if (userReportsIntoCurrentUser) {
      return (
        feedback.visibility == FeedbackVisibility.MANAGER_ONLY ||
        feedback.visibility == FeedbackVisibility.RECEIVER_MANAGER ||
        feedback.visibility == FeedbackVisibility.SYSTEM ||
        feedback.visibility == FeedbackVisibility.PUBLIC
      );
    }
    return false;
  }

  private async assertSameOrganization(
    giver: Pick<IUser, 'organizationToken'>,
    receiverToken: FeedbackReceiverToken,
  ) {
    if (isUserToken(receiverToken)) {
      const receiver = await this.usersService.getByToken(receiverToken);
      if (!receiver) {
        throw new BadRequestException(
          `Receiver ${receiverToken} doesn't exist`,
        );
      } else if (receiver.organizationToken !== giver.organizationToken) {
        throw new BadRequestException();
      }
    } else if (receiverToken !== giver.organizationToken) {
      throw new BadRequestException();
    }
  }
}
