import { ISessionUserSnapshot } from '@backend/auth/session_user';
import { TransactionalEntityManager } from '@backend/common/typeorm';
import { EmailService } from '@backend/email/email.service';
import { EventsService } from '@backend/events/events.service';
import { FeaturesService } from '@backend/features/features.service';
import { FeedbackRequestService } from '@backend/feedback/feedback_request.service';
import { QuestionSetsService } from '@backend/question_sets/question_sets.service';
import { QuestionsService } from '@backend/questions/questions.service';
import { ReactionsService } from '@backend/reactions/reactions.service';
import { BlockBuilder, linkButton } from '@backend/slack/blocks';
import { SlackNotificationsService } from '@backend/slack/notifications/slack_notifications.service';
import { UsersService } from '@backend/users/users.service';
import { Injectable, Logger } from '@nestjs/common';
import { daysAgo } from '@shared/dates';
import { EventSource, createFeedbackGivenEvent } from '@shared/events';
import { exhaustiveCheck } from '@shared/exhaustiveCheck';
import { Feature } from '@shared/features';
import { UserFeedbackResponse } from '@shared/feedback';
import { NotificationType } from '@shared/notitifications';
import { QuestionSetToken } from '@shared/questionSets';
import { QuestionToken } from '@shared/questions';
import { ReviewCycleToken } from '@shared/review-cycles';
import {
  FeedbackRequestToken,
  FeedbackToken,
  FeedbackType,
  FeedbackVisibility,
  IFeedback,
  IFeedbackResponse,
  IRecentFeedbackResponse,
  IUser,
  OrganizationToken,
  UserToken,
  assertUserToken,
  isUserToken,
} from '@shared/types';
import { uniq } from 'lodash';
import {
  And,
  Between,
  DataSource,
  Equal,
  FindManyOptions,
  FindOneOptions,
  FindOptionsWhere,
  In,
  LessThan,
  Like,
  MoreThan,
  MoreThanOrEqual,
  Not,
} from 'typeorm';

import { createExportResponseRows } from './createExportResponseRows';
import { Feedback } from './feedback.entity';
import { QuestionResponseService } from './question_response.service';

const RECENT_FEEDBACK_THRESHOLD_DAYS = 365;

type FeedbackOrigin =
  | UnsolicitedFeedbackOrigin
  | ImpactFeedbackOrigin
  | RequestFeedbackOrigin;

export interface BaseFeedbackOrigin {
  type: string;
  organizationToken: OrganizationToken;
}

export interface UnsolicitedFeedbackOrigin extends BaseFeedbackOrigin {
  type: 'unsolicited';
  giverToken: UserToken;
  receiverToken: UserToken;
  feedbackType: FeedbackType;
  templateToken: QuestionSetToken;
}

export interface ImpactFeedbackOrigin extends BaseFeedbackOrigin {
  type: 'impact';
  giverToken: UserToken;
  receiverToken: UserToken;
  entityToken: string;
  feedbackType: FeedbackType;
}

export interface RequestFeedbackOrigin extends BaseFeedbackOrigin {
  type: 'request';
  feedbackRequestToken: FeedbackRequestToken;
  reviewCycleToken?: ReviewCycleToken;
}

interface FeedbackRecievedDetails {
  fromName: string;
  feedbackToken: FeedbackToken;
}

const COUNTABLE_FEEDBACK_TYPES = [
  FeedbackType.FEEDBACK,
  FeedbackType.OPEN_ENDED,
  FeedbackType.TEMPLATE,
  FeedbackType.UPWARD,
]
  .map((type) => `'${type}'`)
  .join(',');

@Injectable()
export class FeedbackService {
  private readonly logger = new Logger(FeedbackService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly slackNotificationsService: SlackNotificationsService,
    private readonly emailService: EmailService,
    private readonly userService: UsersService,
    private readonly questionResponseService: QuestionResponseService,
    private readonly eventsService: EventsService,
    private readonly feedbackRequestService: FeedbackRequestService,
    private readonly reactionsService: ReactionsService,
    private readonly questionsService: QuestionsService,
    private readonly questionSetsService: QuestionSetsService,
    private readonly featuresService: FeaturesService,
  ) {}

  get repository() {
    return this.dataSource.getRepository(Feedback);
  }

  async updateResponse(
    token: FeedbackToken,
    giverToken: UserToken,
    questionToken: QuestionToken,
    text: string,
    visibility?: FeedbackVisibility,
  ): Promise<IFeedback> {
    return await this.dataSource.transaction(
      async (transactionalEntityManager) => {
        const repository = transactionalEntityManager?.getRepository(Feedback);
        const feedback = await repository.findOneBy({
          token,
          giverToken,
        });
        if (!feedback) {
          return null;
        }
        const response = {
          questionToken,
          text,
          visibility,
        };
        return await this.updateFeedback(
          feedback,
          [response],
          transactionalEntityManager,
        );
      },
    );
  }

  async deleteByEntity(entityToken: string) {
    const feedback = await this.repository.find({
      where: {
        entityToken,
      },
    });
    const feedbackTokens = feedback.map((f) => f.token);
    await this.repository.softRemove(feedback);
    await this.questionResponseService.deleteByFeedback(feedbackTokens);
  }

  async giveUnsolicitedFeedback(
    currentUser: ISessionUserSnapshot,
    receiverToken: UserToken,
    response: UserFeedbackResponse,
  ) {
    const origin: UnsolicitedFeedbackOrigin = {
      type: 'unsolicited',
      giverToken: currentUser.token,
      receiverToken,
      organizationToken: currentUser.organizationToken,
      feedbackType: FeedbackType.FEEDBACK,
      templateToken: null,
    };
    const { feedback, hasReceiverVisibleFeedback } =
      await this.dataSource.transaction(async (transactionalEntityManager) => {
        return await this.giveFeedback(
          origin,
          [response],
          transactionalEntityManager,
        );
      });
    assertUserToken(feedback.receiverToken);
    const receiver = await this.userService.getByToken(feedback.receiverToken);
    if (hasReceiverVisibleFeedback && receiver) {
      try {
        await this.notifyFeedbackRecieved(receiver, {
          fromName: currentUser.name,
          feedbackToken: feedback.token,
        });
      } catch (error) {
        this.logger.error(
          `Failed to send feedback notification to slack: ${feedback.token}`,
        );
        this.logger.error(error);
      }
    }

    return feedback;
  }

  async notifyFeedbackRecieved(user: IUser, details: FeedbackRecievedDetails) {
    const feedbackUrl = `${process.env.FLINT_WEB_URL}/feedback/${details.feedbackToken}/view`;
    if (user.slackId) {
      await this.slackNotificationsService.sendNotification(
        user,
        new BlockBuilder()
          .mrkdwn(`You've received feedback from ${details.fromName}.`)
          .actions([linkButton(feedbackUrl)])
          .getBlocks(),
        NotificationType.FEEDBACK_RECEIVED,
      );
    } else {
      await this.emailService.sendNotification(
        user,
        {
          subject: 'You have received feedback',
          message: `You've received feedback from ${details.fromName}.`,
          buttonLink: feedbackUrl,
          buttonText: 'View in Flint',
        },
        NotificationType.FEEDBACK_RECEIVED,
      );
    }
  }

  async giveFeedback(
    feedbackOrigin: FeedbackOrigin,
    responses: UserFeedbackResponse[],
    transactionalEntityManager: TransactionalEntityManager,
    source?: EventSource,
  ): Promise<{
    feedback: IFeedback;
    hasReceiverVisibleFeedback: boolean;
    hasManagerVisibleFeedback: boolean;
  }> {
    const feedback = await this.getOrCreateFeedbackFromOrigin(
      feedbackOrigin,
      transactionalEntityManager,
    );
    const answeredQuestions = new Set<QuestionToken | null>([
      ...feedback.responses.map((r) => r.questionToken),
    ]);

    const updatedFeedback = await this.updateFeedback(
      feedback,
      responses,
      transactionalEntityManager,
    );

    const updatedResponses = updatedFeedback?.responses ?? [];
    const newResponses = updatedResponses.filter(
      (r) => !answeredQuestions.has(r.questionToken),
    );
    if (newResponses.length > 0) {
      await this.eventsService.record(
        createFeedbackGivenEvent(
          feedback.organizationToken,
          feedback.giverToken,
          feedback.token,
          feedback.receiverToken,
          feedback.entityToken,
          feedback.feedbackRequestToken,
          feedback.reviewCycleToken,
          source,
        ),
        transactionalEntityManager,
      );
    }
    const hasReceiverVisibleFeedback = newResponses.some(
      (questionResponse) =>
        questionResponse.visibility === FeedbackVisibility.RECEIVER_MANAGER ||
        questionResponse.visibility === FeedbackVisibility.RECEIVER_ONLY,
    );
    const hasManagerVisibleFeedback = newResponses.some(
      (questionResponse) =>
        questionResponse.visibility === FeedbackVisibility.RECEIVER_MANAGER ||
        questionResponse.visibility === FeedbackVisibility.MANAGER_ONLY,
    );

    return {
      feedback: updatedFeedback,
      hasReceiverVisibleFeedback,
      hasManagerVisibleFeedback,
    };
  }

  private async getOrCreateFeedbackFromOrigin(
    origin: FeedbackOrigin,
    transactionalEntityManager: TransactionalEntityManager,
  ): Promise<Feedback | null> {
    const repository = transactionalEntityManager.getRepository(Feedback);

    switch (origin.type) {
      case 'impact': {
        return await this.getOrCreateFeedbackFromImpact(
          origin,
          transactionalEntityManager,
        );
      }
      case 'unsolicited': {
        this.logger.log(
          `Creating unsolicited feedback from ${origin.giverToken} to ${origin.receiverToken}`,
        );
        return await repository.save({
          token: Feedback.generateToken(),
          organizationToken: origin.organizationToken,
          type: origin.feedbackType,
          giverToken: origin.giverToken,
          receiverToken: origin.receiverToken,
          responses: [],
          templateToken: origin.templateToken,
        });
      }
      case 'request': {
        return await this.getOrCreateFeedbackFromRequest(
          origin.feedbackRequestToken,
          transactionalEntityManager,
          origin.reviewCycleToken,
        );
      }
    }
    exhaustiveCheck(origin);
  }

  async findAndCount(
    options: FindManyOptions<Feedback>,
    entityManager?: TransactionalEntityManager,
  ) {
    const repository = entityManager
      ? entityManager.getRepository(Feedback)
      : this.repository;
    return await repository.findAndCount(options);
  }

  async find(
    where?: FindOptionsWhere<Feedback>,
    transactionalEntityManager?: TransactionalEntityManager,
  ): Promise<IFeedback | null> {
    const repository =
      transactionalEntityManager?.getRepository(Feedback) ?? this.repository;
    const feedback = await repository.findOne({
      where,
      relations: ['responses'],
      order: { createdDate: 'ASC' },
    });
    if (feedback) {
      await this.questionsService.injectQuestions(feedback.responses);
    }
    return feedback;
  }

  async findByEntity(
    entityToken: string,
    where?: FindOptionsWhere<Feedback>,
  ): Promise<IFeedbackResponse> {
    const feedback = await this.repository.find({
      where: {
        ...where,
        entityToken,
      },
      order: { createdDate: 'ASC' },
      relations: ['responses'],
    });
    return await this.createFeedbackResponse(feedback);
  }

  findOne(options: FindOneOptions<Feedback>) {
    return this.repository.findOne(options);
  }

  async findCycleFeedback(
    feedbackType: FeedbackType,
    reviewCycleToken: ReviewCycleToken,
    receiverToken: UserToken,
  ) {
    const feedback = await this.repository.find({
      where: {
        type: Equal(feedbackType),
        reviewCycleToken: Equal(reviewCycleToken),
        receiverToken: Equal(receiverToken),
      },
      relations: { responses: true },
      order: { createdDate: 'ASC' },
    });
    return feedback;
  }

  async exportCycleResponses(
    formName: string,
    feedbackType: FeedbackType,
    questionSetToken: QuestionSetToken,
    reviewCycleToken: ReviewCycleToken,
  ) {
    const feedback = await this.repository.find({
      where: {
        type: Equal(feedbackType),
        reviewCycleToken: Equal(reviewCycleToken),
      },
      relations: { responses: true },
    });
    const userTokens = feedback.flatMap((item) => [
      item.receiverToken,
      item.giverToken,
    ]);
    const userNameMap = await this.userService.createUserTokenNameMap(
      userTokens,
    );
    const questionSet = await this.questionSetsService.getByToken(
      questionSetToken,
    );

    return feedback.flatMap((item) =>
      createExportResponseRows(
        formName,
        questionSet,
        item.responses,
        item.receiverToken,
        item.giverToken,
        userNameMap,
        item.createdDate,
      ),
    );
  }

  async findRecentFeedback(
    currentUser: ISessionUserSnapshot,
    userToken: UserToken,
    isReceived: boolean,
    reviewCycleToken?: ReviewCycleToken,
    limit?: number,
    feedbackType?: FeedbackType,
  ): Promise<IRecentFeedbackResponse> {
    const isViewingOwnFeedback = userToken === currentUser.token;
    if (
      isViewingOwnFeedback &&
      reviewCycleToken &&
      (await this.featuresService.booleanValue(
        Feature.DISABLE_CYCLE_RELEASE,
        currentUser.organizationToken,
      ))
    ) {
      // If the user is viewing their own feedback for a cycle, and cycle
      // releasing is disabled, don't return any feedback.
      return {
        feedback: isReceived ? [] : null,
        given: isReceived ? null : [],
        userTokenNameMap: {},
        userMap: {
          [userToken]: await this.userService.getByToken(userToken),
        },
        reactionSummaryMap: {},
      };
    }

    const recentDateThreshold = daysAgo(RECENT_FEEDBACK_THRESHOLD_DAYS);
    const where: FindOptionsWhere<Feedback> = {
      ...(reviewCycleToken
        ? {}
        : { createdDate: MoreThan(recentDateThreshold) }),
      type:
        feedbackType ||
        In([
          FeedbackType.FEEDBACK,
          FeedbackType.OPEN_ENDED,
          FeedbackType.TEMPLATE,
          FeedbackType.UPWARD,
        ]),
      reviewCycleToken,
      isDraft: false,
    };
    if (isReceived) {
      where.receiverToken = userToken;
      where.responses = {
        visibility: In([
          !isViewingOwnFeedback
            ? FeedbackVisibility.MANAGER_ONLY
            : FeedbackVisibility.RECEIVER_ONLY,
          FeedbackVisibility.RECEIVER_MANAGER,
          FeedbackVisibility.SYSTEM,
        ]),
      };
    } else {
      where.giverToken = userToken;
      where.receiverToken = Not(Like('p_%' as any));
      where.responses = { visibility: Not(FeedbackVisibility.PUBLIC) };
    }

    const feedback = await this.repository.find({
      where,
      order: { createdDate: -1 },
      relations: { feedbackRequest: true, responses: true },
      take: limit,
    });
    for (const f of feedback) {
      await this.questionsService.injectQuestions(f.responses);
    }
    const { userTokenNameMap, userMap } = await this.getUserTokenNameMap(
      feedback,
    );
    const responseTokens = feedback.flatMap((feedbackItem) =>
      feedbackItem.responses.map((response) => response.token),
    );
    const { reactionSummaryMap, userMap: reactionsUserMap } =
      await this.reactionsService.createReactionSummaryMap(responseTokens);
    const receiverOrGiver = await this.userService.getByToken(userToken);

    return {
      feedback: isReceived ? feedback : null,
      given: isReceived ? null : feedback,
      userTokenNameMap,
      userMap: {
        ...userMap,
        ...reactionsUserMap,
        [userToken]: receiverOrGiver,
      },
      reactionSummaryMap,
    };
  }

  async countByEntity(
    organizationToken: OrganizationToken,
    receiverTokens: UserToken[],
    since: Date,
    until: Date,
    visibility: FeedbackVisibility[],
  ): Promise<Map<string, number>> {
    return await this.repository
      .createQueryBuilder('feedback')
      .select('"entityToken"')
      .addSelect('COUNT(feedback.token)', 'count')
      .groupBy('"entityToken"')
      .where({
        organizationToken,
        createdDate: And(MoreThanOrEqual(since), LessThan(until)),
        receiverToken: In(receiverTokens),
        visibility: In(visibility),
      })
      .getRawMany<{ entityToken: string; count: string }>()
      .then((rows) => {
        return rows.reduce((results, row) => {
          results.set(row.entityToken, parseInt(row.count));
          return results;
        }, new Map<string, number>());
      });
  }

  async countByReceiver(
    receiverTokens: UserToken[],
  ): Promise<Record<UserToken, number>> {
    if (!receiverTokens || receiverTokens.length === 0) {
      return {};
    }

    const results = await this.repository
      .createQueryBuilder()
      .select('"receiverToken"')
      .addSelect('COUNT(*)', 'count')
      .groupBy('"receiverToken"')
      .where('"receiverToken" IN (:...receiverTokens)', {
        receiverTokens,
      })
      .andWhere(`type IN (${COUNTABLE_FEEDBACK_TYPES})`)
      .andWhere(`visibility != '${FeedbackVisibility.RECEIVER_ONLY}'`)
      .getRawMany<{ receiverToken: string; count: string }>();

    const counts: Record<string, number> = {};
    for (const result of results) {
      counts[result.receiverToken] = parseInt(result.count);
    }
    return counts;
  }

  async countByGivers(
    giverTokens: UserToken[],
  ): Promise<Record<UserToken, number>> {
    if (!giverTokens || giverTokens.length === 0) {
      return {};
    }
    const results = await this.repository
      .createQueryBuilder()
      .select('"giverToken"')
      .addSelect('COUNT(*)', 'count')
      .groupBy('"giverToken"')
      .where(`"giverToken" IN (:...giverTokens)`, {
        giverTokens,
      })
      .andWhere(`type IN (${COUNTABLE_FEEDBACK_TYPES})`)
      .getRawMany<{ giverToken: string; count: string }>();

    const counts: Record<string, number> = {};
    for (const result of results) {
      counts[result.giverToken] = parseInt(result.count);
    }
    return counts;
  }

  async countGiversToReceiver(receiverToken: UserToken) {
    const results = await this.repository
      .createQueryBuilder()
      .select('"giverToken"')
      .addSelect('COUNT(*)', 'count')
      .groupBy('"giverToken"')
      .where(
        `text IS NOT NULL AND "receiverToken" = :receiverToken AND "giverToken" != :receiverToken`,
        {
          receiverToken,
        },
      )
      .orderBy('count', 'DESC')
      .getRawMany<{ giverToken: string; count: string }>();

    const counts: Record<string, number> = {};
    for (const result of results) {
      counts[result.giverToken] = parseInt(result.count);
    }
    return counts;
  }

  async countBetween(
    from: Date,
    to: Date,
    organizationTokens?: OrganizationToken[],
  ) {
    return await this.repository.count({
      where: {
        createdDate: Between(from, to),
        organizationToken: organizationTokens
          ? In(organizationTokens)
          : undefined,
      },
    });
  }

  async count(options: FindManyOptions<Feedback>) {
    return await this.repository.count(options);
  }

  private async updateFeedback(
    feedback: Feedback,
    responses: UserFeedbackResponse[],
    transactionalEntityManager: TransactionalEntityManager,
  ): Promise<Feedback> {
    const repository = transactionalEntityManager.getRepository(Feedback);
    const questionSet = feedback.templateToken
      ? await this.questionSetsService.getByToken(feedback.templateToken)
      : null;
    for (const response of responses) {
      if (questionSet) {
        const isValidQuestion = questionSet.questions.some(
          (q) => q.token === response.questionToken,
        );
        if (!isValidQuestion) {
          continue;
        }
      }
      await this.questionResponseService.upsertResponse(
        feedback,
        response,
        transactionalEntityManager,
      );
    }

    const updatedFeedback = await repository.findOne({
      where: {
        token: feedback.token,
        organizationToken: feedback.organizationToken,
      },
      relations: ['responses'],
    });
    const deleted = updatedFeedback.responses.length === 0;
    if (deleted) {
      await repository.softRemove(updatedFeedback);
    }

    return deleted ? null : updatedFeedback;
  }

  /**
   * Update visibility of all feedback along with their responses
   */
  async updateVisibility(
    where: FindOptionsWhere<Feedback>,
    visibility: FeedbackVisibility,
  ) {
    const feedback = await this.repository.findBy(where);
    feedback.forEach((f) => (f.visibility = visibility));
    const feedbackTokens = feedback.map((f) => f.token);
    await this.questionResponseService.updateVisibility(
      {
        feedbackToken: In(feedbackTokens),
      },
      visibility,
    );
  }

  private async createFeedbackResponse(
    feedback: Feedback[],
  ): Promise<IFeedbackResponse> {
    const { userTokenNameMap, userMap } = await this.getUserTokenNameMap(
      feedback,
    );
    for (const f of feedback) {
      await this.questionsService.injectQuestions(f.responses);
    }
    return { feedback, userTokenNameMap, userMap };
  }

  async getUserTokenNameMap(feedback: Feedback[]) {
    const userTokens = uniq(
      feedback.flatMap((f) => [
        f.giverToken,
        f.receiverToken,
        f.feedbackRequest?.requesterToken,
      ]),
    ).filter(isUserToken);
    const userTokenNameMap = await this.userService.createUserTokenNameMap(
      userTokens,
    );
    const userMap = await this.userService.createUserMap(userTokens);
    return { userTokenNameMap, userMap };
  }

  async get(
    feedbackToken: FeedbackToken,
    transactionalEntityManager?: TransactionalEntityManager,
  ) {
    const repository =
      transactionalEntityManager?.getRepository(Feedback) ?? this.repository;
    return await repository.findOneBy({ token: feedbackToken });
  }

  private async getOrCreateFeedbackFromImpact(
    origin: ImpactFeedbackOrigin,
    transactionalEntityManager: TransactionalEntityManager,
  ) {
    const repository = transactionalEntityManager.getRepository(Feedback);
    const feedback = await repository.findOne({
      where: {
        entityToken: origin.entityToken,
        giverToken: origin.giverToken,
      },
      relations: ['responses'],
    });
    if (feedback) {
      return feedback;
    }
    this.logger.log(
      `Creating impact feedback from ${origin.giverToken} to ${origin.receiverToken} on ${origin.entityToken}}`,
    );

    return await repository.save({
      token: Feedback.generateToken(),
      organizationToken: origin.organizationToken,
      type: origin.feedbackType,
      giverToken: origin.giverToken,
      receiverToken: origin.receiverToken,
      entityToken: origin.entityToken,
      responses: [],
    });
  }

  private async getOrCreateFeedbackFromRequest(
    feedbackRequestToken: FeedbackRequestToken,
    transactionalEntityManager: TransactionalEntityManager,
    reviewCycleToken?: ReviewCycleToken,
  ): Promise<Feedback> {
    const repository = transactionalEntityManager.getRepository(Feedback);

    const feedbackRequest = await this.feedbackRequestService.getByToken(
      feedbackRequestToken,
    );
    const feedback = await repository.findOne({
      where: {
        feedbackRequestToken: feedbackRequest.token,
      },
      relations: ['responses'],
    });
    if (feedback) {
      return feedback;
    }

    this.logger.log(
      `Creating feedback from request ${feedbackRequest.token} by ${feedbackRequest.giverToken} to ${feedbackRequest.receiverToken}`,
    );

    return await repository.save(
      repository.create({
        token: Feedback.generateToken(),
        type: feedbackRequest.type,
        organizationToken: feedbackRequest.organizationToken,
        receiverToken: feedbackRequest.receiverToken,
        giverToken: feedbackRequest.giverToken,
        responses: [],
        feedbackRequest,
        reviewCycleToken,
        visibility: feedbackRequest.visibility,
        templateToken: feedbackRequest.questionSetToken,
      }),
    );
  }
}
