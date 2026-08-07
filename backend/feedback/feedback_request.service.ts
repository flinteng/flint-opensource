import { ISessionUserSnapshot } from '@backend/auth/session_user';
import { TransactionalEntityManager } from '@backend/common/typeorm';
import { EmailService } from '@backend/email/email.service';
import { EventsService } from '@backend/events/events.service';
import { FeaturesService } from '@backend/features/features.service';
import { BlockBuilder, actionButton, linkButton } from '@backend/slack/blocks';
import { SlackNotificationsService } from '@backend/slack/notifications/slack_notifications.service';
import { ButtonAction } from '@backend/slack_interactions/interactions';
import { TasksService } from '@backend/tasks/tasks.service';
import { UsersService } from '@backend/users/users.service';
import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  forwardRef,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventSource, createFeedbackRequestedEvent } from '@shared/events';
import { Feature } from '@shared/features';
import { UserFeedbackResponse } from '@shared/feedback';
import { formatLongDate } from '@shared/formatLongDate';
import { NotificationType } from '@shared/notitifications';
import { ReviewCycleToken } from '@shared/review-cycles';
import {
  FeedbackRequestToken,
  IFeedback,
  IFeedbackRequest,
  IUser,
  ManagerVisibleFeedbackVisibility,
  OrganizationToken,
  ReceiverVisibleFeedbackVisibility,
  TaskToken,
  TaskType,
  UserToken,
  WithOrganizationToken,
  assertUserToken,
  isUserToken,
} from '@shared/types';
import { isManagerOf } from '@shared/users';
import { KnownBlock } from '@slack/types';
import {
  DataSource,
  Equal,
  FindManyOptions,
  FindOneOptions,
  In,
  IsNull,
  Not,
} from 'typeorm';

import { FeedbackService } from './feedback.service';
import { FeedbackRequest } from './feedback_request.entity';

@Injectable()
export class FeedbackRequestService {
  private readonly logger = new Logger(FeedbackRequestService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly userService: UsersService,
    private readonly eventsService: EventsService,
    private readonly usersService: UsersService,
    private readonly configService: ConfigService,
    private readonly slackNotificationService: SlackNotificationsService,
    private readonly tasksService: TasksService,
    @Inject(forwardRef(() => FeedbackService))
    private readonly feedbackService: FeedbackService,
    private readonly emailService: EmailService,
    private readonly featuresService: FeaturesService,
  ) {}

  get repository() {
    return this.dataSource.getRepository(FeedbackRequest);
  }

  findOne(options: FindOneOptions<FeedbackRequest>) {
    return this.repository.findOne(options);
  }

  findAndCount(options: FindManyOptions<FeedbackRequest>) {
    return this.repository.findAndCount(options);
  }

  async deleteAll(tokens: FeedbackRequestToken[]) {
    await this.repository.softDelete({
      token: In(tokens),
    });
  }

  async sendReminders(
    organizationToken: OrganizationToken,
    reviewCycleToken: ReviewCycleToken,
    timing: 'in-progress' | 'due' | 'overdue',
    type,
  ) {
    const incompleteRequests = await this.repository.find({
      where: {
        organizationToken: Equal(organizationToken),
        reviewCycleToken: Equal(reviewCycleToken),
        type: Equal(type),
        task: {
          dueDate: Not(IsNull()),
          completedDate: IsNull(),
          declinedDate: IsNull(),
        },
      },
      relations: ['task', 'receiver', 'giver'],
    });
    for (const request of incompleteRequests) {
      if (timing === 'overdue') {
        await this.notifyFeedbackRequestOverdue(request);
      } else {
        await this.notifyFeedbackRequestReminder(request, timing === 'due');
      }
    }
  }

  async notifyFeedbackRequestOverdue(request: FeedbackRequest) {
    const giveFeedbackUrl = `${this.flintWebUrl}/feedback/give?t=${request.task.token}`;
    const message = `Your feedback for ${request.receiver.name} is overdue. Complete it now.`;
    if (request.giver.slackId) {
      await this.slackNotificationService.sendNotification(
        request.giver,
        new BlockBuilder()
          .mrkdwn(message)
          .actions([
            actionButton(
              ButtonAction.GIVE_FEEDBACK_ACTION,
              'Give Feedback',
              request.task.token,
            ),
            actionButton(
              ButtonAction.DECLINE_FEEDBACK_REQUEST,
              'Decline',
              request.task.token,
              'normal',
            ),
            linkButton(giveFeedbackUrl),
          ])
          .getBlocks(),
        NotificationType.CYCLE_FEEDBACK_REQUESTED_OVERDUE,
      );
    } else {
      await this.emailService.sendNotification(
        request.giver,
        {
          subject: `Your feedback for ${request.receiver.name} is overdue`,
          message,
          buttonLink: giveFeedbackUrl,
          buttonText: 'View in Flint',
        },
        NotificationType.CYCLE_FEEDBACK_REQUESTED_OVERDUE,
      );
    }
  }

  async notifyFeedbackRequestReminder(request: FeedbackRequest, due: boolean) {
    const giveFeedbackUrl = `${this.flintWebUrl}/feedback/give?t=${request.task.token}`;

    if (request.giver.slackId) {
      await this.slackNotificationService.sendNotification(
        request.giver,
        new BlockBuilder()
          .mrkdwn(
            `Remember to submit your feedback for ${request.receiver.name} by ${
              due ? 'the end of the day' : formatLongDate(request.task.dueDate)
            }.`,
          )
          .actions([
            actionButton(
              ButtonAction.GIVE_FEEDBACK_ACTION,
              'Give Feedback',
              request.task.token,
            ),
            actionButton(
              ButtonAction.DECLINE_FEEDBACK_REQUEST,
              'Decline',
              request.task.token,
              'normal',
            ),
            linkButton(giveFeedbackUrl),
          ])
          .getBlocks(),
        NotificationType.FEEDBACK_REQUESTED_REMINDER,
      );
    } else {
      await this.emailService.sendNotification(
        request.giver,
        {
          subject: `Remember to submit your feedback`,
          message: `Remember to submit your feedback for ${
            request.receiver.name
          } by ${
            due ? 'the end of the day' : formatLongDate(request.task.dueDate)
          }.`,
          buttonLink: giveFeedbackUrl,
          buttonText: 'View in Flint',
        },
        NotificationType.FEEDBACK_REQUESTED_REMINDER,
      );
    }
  }

  async insert(
    attributes: WithOrganizationToken<FeedbackRequest>,
  ): Promise<FeedbackRequest> {
    const token = FeedbackRequest.generateToken();
    await this.repository.insert({
      ...attributes,
      token,
    });
    const feedbackRequest = await this.getByToken(token);
    await this.eventsService.record(
      createFeedbackRequestedEvent(
        feedbackRequest.organizationToken,
        feedbackRequest.requesterToken,
        feedbackRequest.token,
        feedbackRequest.giverToken,
      ),
    );
    return feedbackRequest;
  }

  async sendRequestCompletedNotification(feedbackRequest: IFeedbackRequest) {
    if (!isUserToken(feedbackRequest.receiverToken)) {
      return;
    }
    const skipManagerNotification = await this.featuresService.booleanValue(
      Feature.SKIP_MANAGER_CYCLE_NOTIFICATIONS,
      feedbackRequest.organizationToken,
    );
    // skip cycle related manager notifications
    if (feedbackRequest.reviewCycleToken && skipManagerNotification) {
      return;
    }

    const giver = await this.usersService.getByToken(
      feedbackRequest.giverToken,
    );
    const receiver = await this.usersService.getByToken(
      feedbackRequest.receiverToken,
    );
    const manager = await this.usersService.getPrimaryManagerOf(receiver);

    if (!manager) {
      return;
    }

    if (!isManagerOf(receiver, feedbackRequest.requesterToken)) {
      return;
    }

    await this.notifyManagerFeedbackRequestCompleted(giver, receiver, manager);
  }

  private async notifyManagerFeedbackRequestCompleted(
    giver: IUser,
    receiver: IUser,
    manager: IUser,
  ) {
    const teamReceiverUrl = this.teamFeedbackUrl(receiver.token);
    if (manager.slackId) {
      const message = createNotificationBlocks(
        `:mag: ${giver.name} completed your request for feedback on ${receiver.name}.\nTake a moment to review the feedback now.`,
        teamReceiverUrl,
      );
      await this.slackNotificationService.sendNotification(
        manager,
        message,
        NotificationType.MANAGER_REQUEST_FEEDBACK_RECEIVED_MANAGER,
      );
    } else {
      await this.emailService.sendNotification(
        manager,
        {
          subject: `${giver.name} completed your request for feedback on ${receiver.name}`,
          title: `🔎 ${giver.name} completed your request for feedback on ${receiver.name}`,
          message: `Take a moment to review the feedback now.`,
          buttonLink: teamReceiverUrl,
          buttonText: 'View in Flint',
        },
        NotificationType.MANAGER_REQUEST_FEEDBACK_RECEIVED_MANAGER,
      );
    }
  }

  async getByToken(token: FeedbackRequestToken) {
    return await this.repository.findOne({
      where: { token },
      relations: ['feedback', 'feedback.responses', 'task'],
    });
  }

  async isVisible(
    currentUser: ISessionUserSnapshot,
    request: IFeedbackRequest,
  ): Promise<boolean> {
    if (request.giverToken == currentUser.token) {
      return true;
    }
    if (
      request.receiverToken == currentUser.token &&
      ReceiverVisibleFeedbackVisibility.includes(request.visibility)
    ) {
      return true;
    }
    if (isUserToken(request.receiverToken)) {
      const receiver = await this.userService.getByToken(request.receiverToken);
      if (
        isManagerOf(receiver, currentUser.token) &&
        ManagerVisibleFeedbackVisibility.includes(request.visibility)
      ) {
        return true;
      }
    }
    return false;
  }

  async delete(requests: IFeedbackRequest[]) {
    if (requests.length === 0) {
      return;
    }
    await this.tasksService.deleteAll(
      requests.map((r) => r.taskToken).filter((token) => !!token),
    );
    await this.deleteAll(requests.map((r) => r.token));
  }

  async requestFeedback({
    attrs,
    notify,
    dueDate,
    includeDecline,
  }: {
    attrs: WithOrganizationToken<IFeedbackRequest>;
    notify: boolean;
    dueDate?: Date;
    // Whether to proactively allow the user to decline the feedback request
    // in their notification.
    includeDecline?: boolean;
  }) {
    if (!isUserToken(attrs.receiverToken)) {
      throw new BadRequestException();
    }

    const receiver = await this.usersService.getByToken(attrs.receiverToken);
    const giver = await this.usersService.getByToken(attrs.giverToken);
    if (
      !giver ||
      !receiver ||
      giver.organizationToken !== receiver.organizationToken
    ) {
      throw new BadRequestException();
    }

    const feedbackRequest = await this.insert(attrs);
    const task = await this.tasksService.create({
      organizationToken: feedbackRequest.organizationToken,
      title:
        receiver.token === attrs.requesterToken
          ? `Provide feedback to ${receiver.name}`
          : `Provide feedback about ${receiver.name}`,
      type: TaskType.FEEDBACK_REQUEST,
      assignedToken: feedbackRequest.giverToken,
      feedbackRequests: [feedbackRequest],
      reviewCycleToken: attrs.reviewCycleToken,
      dueDate,
    });
    feedbackRequest.taskToken = task.token;
    if (notify) {
      await this.notifyFeedbackRequested(
        giver,
        task.token,
        receiver.name,
        includeDecline,
      );
    }
    return feedbackRequest;
  }

  async giveRequestedFeedback(
    giver: Pick<IUser, 'name' | 'organizationToken'>,
    feedbackRequestToken: FeedbackRequestToken,
    responses: UserFeedbackResponse[],
    source = EventSource.WEB,
  ): Promise<IFeedback> {
    const {
      feedback,
      feedbackRequest,
      hasReceiverVisibleFeedback,
      hasManagerVisibleFeedback,
    } = await this.dataSource.transaction(
      async (transactionalEntityManager) => {
        const feedbackRequestRepository =
          transactionalEntityManager.getRepository(FeedbackRequest);
        const feedbackRequest = await feedbackRequestRepository.findOne({
          where: {
            token: feedbackRequestToken,
            organizationToken: giver.organizationToken,
          },
          relations: ['task'],
        });
        const feedbackResponse = await this.feedbackService.giveFeedback(
          {
            type: 'request',
            feedbackRequestToken,
            organizationToken: giver.organizationToken,
            reviewCycleToken: feedbackRequest.reviewCycleToken,
          },
          responses.map((r) => ({
            ...r,
            visibility: feedbackRequest.visibility,
          })),
          transactionalEntityManager,
          source,
        );
        await this.tasksService.complete(
          feedbackRequest.task.token,
          transactionalEntityManager,
        );

        return { ...feedbackResponse, feedbackRequest };
      },
    );

    assertUserToken(feedback.receiverToken);
    const receiver = await this.usersService.getByToken(feedback.receiverToken);
    if (hasReceiverVisibleFeedback && receiver) {
      await this.feedbackService.notifyFeedbackRecieved(receiver, {
        fromName: giver.name,
        feedbackToken: feedback.token,
      });
    }

    if (hasManagerVisibleFeedback) {
      if (isManagerOf(receiver, feedbackRequest.requesterToken)) {
        await this.sendRequestCompletedNotification(feedbackRequest);
      } else {
        // TODO(james) send manager feedback notification ??
      }
    }

    return feedback;
  }

  async completeRequest(
    feedbackRequestToken: FeedbackRequestToken,
    transactionalEntityManager: TransactionalEntityManager,
  ) {
    const repository =
      transactionalEntityManager.getRepository(FeedbackRequest);
    const feedbackRequest = await repository.findOne({
      where: { token: feedbackRequestToken },
    });
    if (feedbackRequest.taskToken) {
      await this.tasksService.complete(
        feedbackRequest.taskToken,
        transactionalEntityManager,
      );
    }
  }

  private get flintWebUrl() {
    return this.configService.get('FLINT_WEB_URL');
  }

  private async notifyFeedbackRequested(
    user: IUser,
    taskToken: TaskToken,
    receiverName: string,
    includeDecline?: boolean,
  ) {
    const message = `You've received a request to give feedback on ${receiverName}.`;
    const giveFeedbackUrl = `${this.flintWebUrl}/feedback/give?t=${taskToken}`;
    if (user.slackId) {
      const buttons: Array<ReturnType<typeof actionButton>> = [
        actionButton(
          ButtonAction.GIVE_FEEDBACK_ACTION,
          'Give Feedback',
          taskToken,
        ),
        includeDecline
          ? actionButton(
              ButtonAction.DECLINE_FEEDBACK_REQUEST,
              'Decline',
              taskToken,
              'normal',
            )
          : null,
        linkButton(giveFeedbackUrl),
      ].filter((b) => !!b);
      await this.slackNotificationService.sendNotification(
        user,
        new BlockBuilder().mrkdwn(message).actions(buttons).getBlocks(),
        NotificationType.FEEDBACK_REQUESTED,
      );
    } else {
      await this.emailService.sendNotification(
        user,
        {
          subject: `You've received a request to give feedback`,
          message,
          buttonLink: giveFeedbackUrl,
          buttonText: 'Give Feedback',
        },
        NotificationType.FEEDBACK_REQUESTED,
      );
    }
  }

  teamFeedbackUrl = (userToken: UserToken) =>
    `${this.flintWebUrl}/team/${userToken}/feedback`;
}

const createNotificationBlocks = (
  notificationText: string,
  buttonUrl: string,
): KnownBlock[] => [
  {
    type: 'section',
    text: {
      type: 'mrkdwn',
      text: `${notificationText}`,
    },
  },
  {
    type: 'actions',
    elements: [
      {
        type: 'button',
        text: {
          type: 'plain_text',
          text: 'View in Flint',
          emoji: true,
        },
        url: encodeURI(buttonUrl),
      },
    ],
  },
];
