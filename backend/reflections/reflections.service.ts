import { ISessionUserSnapshot } from '@backend/auth/session_user';
import { TransactionalEntityManager } from '@backend/common/typeorm';
import { IEmailTemplateParams } from '@backend/email/email.service';
import { EventsService } from '@backend/events/events.service';
import { FeaturesService } from '@backend/features/features.service';
import { createExportResponseRows } from '@backend/feedback/createExportResponseRows';
import { ImpactsService } from '@backend/impacts/impacts.service';
import { QuestionSetsService } from '@backend/question_sets/question_sets.service';
import { QuestionsService } from '@backend/questions/questions.service';
import { ReactionsService } from '@backend/reactions/reactions.service';
import { markdownBlock } from '@backend/slack/blocks';
import { SlackNotificationsService } from '@backend/slack/notifications/slack_notifications.service';
import { TagService } from '@backend/tags/tag.service';
import { TasksService } from '@backend/tasks/tasks.service';
import { UserNotificationsService } from '@backend/user-notifications/user-notifications.service';
import { UsersService } from '@backend/users/users.service';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { IComment } from '@shared/comments';
import { EventSource, createReflectionCompleteEvent } from '@shared/events';
import { Feature } from '@shared/features';
import { NotificationType } from '@shared/notitifications';
import { isQuestionLabel } from '@shared/questions';
import {
  CreateSelfReflectionResponse,
  GetReflectionResponse,
  IReflection,
  IReflectionResponse,
  NewReflectionRequest,
  NewReflectionResponse,
  ProductName,
  ReflectionResponseInput,
  ReflectionResponseToken,
  ReflectionScheduleEventToken,
  ReflectionState,
  ReflectionToken,
  UpdateReflectionRequest,
  UpdateReflectionResponse,
  isManagerReflection,
  isMultipleChoiceResponse,
  isRankResponse,
  isRatingResponse,
  isReflectionToken,
  isTextResponse,
  productDetails,
} from '@shared/reflections';
import { IReviewCycle, ReviewCycleToken } from '@shared/review-cycles';
import { ITag, isTagToken } from '@shared/tags';
import {
  ITask,
  IUser,
  OrganizationToken,
  UserRole,
  UserToken,
  isImpactToken,
} from '@shared/types';
import { isManagerOf } from '@shared/users';
import { KnownBlock } from '@slack/types';
import { addDays } from 'date-fns';
import { assign, capitalize, groupBy } from 'lodash';
import {
  DataSource,
  Equal,
  FindOneOptions,
  FindOptionsWhere,
  In,
  IsNull,
  Not,
  Repository,
} from 'typeorm';

import { Reflection } from './reflection.entity';
import { ReflectionResponse } from './reflection_response.entity';

const relations = [
  'accomplishments',
  'accomplishments.user',
  'author',
  'receiver',
  'reviewCycle',
  'tags',
  'responses',
  'task',
];

@Injectable()
export class ReflectionsService {
  private readonly logger = new Logger(ReflectionsService.name);
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Reflection)
    private readonly repository: Repository<Reflection>,
    @InjectRepository(ReflectionResponse)
    private readonly responseRepository: Repository<ReflectionResponse>,
    private readonly impactsService: ImpactsService,
    private readonly usersService: UsersService,
    private readonly configService: ConfigService,
    private readonly slackNotificationsService: SlackNotificationsService,
    private readonly tagService: TagService,
    private readonly tasksService: TasksService,
    private readonly reactionsService: ReactionsService,
    private readonly eventsService: EventsService,
    private readonly userNotificationsService: UserNotificationsService,
    private readonly featuresService: FeaturesService,
    private readonly questionsService: QuestionsService,
    private readonly questionSetsService: QuestionSetsService,
  ) {}

  async preventEdits(request: {
    reflectionTokens: ReflectionToken[];
    organizationToken: OrganizationToken;
    em: TransactionalEntityManager;
    undo: boolean;
  }) {
    const { reflectionTokens, organizationToken, em, undo } = request;
    if (reflectionTokens.length === 0) {
      return;
    }

    const repository = em.getRepository(Reflection);
    await repository.update(
      {
        token: In(reflectionTokens),
        organizationToken,
      },
      { canEdit: undo },
    );
  }

  async newSelfReflection(
    currentUser: ISessionUserSnapshot,
  ): Promise<CreateSelfReflectionResponse> {
    const token = Reflection.generateToken();

    const now = new Date();
    await this.dataSource.transaction(async (transactionalEntityManager) => {
      const repository = transactionalEntityManager.getRepository(Reflection);
      await repository.save({
        token,
        organizationToken: currentUser.organizationToken,
        receiverToken: currentUser.token,
        title: 'December 2023 Self Reflection',
        authorToken: currentUser.token,
        privateNote: '',
        accomplishments: [],
        textContext: '',
        tags: [],
        state: ReflectionState.DRAFT,
        startDate: addDays(now, -14),
        endDate: now,
        questionSetToken: 'rqs_self',
        includeWork: false,
        includePrivateNote: false,
      });
    });
    const reflection = await this.getByToken(currentUser, token);
    return {
      reflection,
    };
  }

  async getByEvent(
    organizationToken: OrganizationToken,
    reflectionScheduleEventToken: ReflectionScheduleEventToken,
    states: ReflectionState[],
  ): Promise<IReflection[]> {
    const reflections = await this.repository.find({
      where: {
        organizationToken,
        reflectionScheduleEventToken,
        state: In(states),
      },
      relations,
    });
    for (const reflection of reflections) {
      this.sanitizeReflection(reflection);
    }

    const reflectionsByState = groupBy(reflections, 'state');
    const draftReflections = reflectionsByState[ReflectionState.DRAFT];
    if (!draftReflections) {
      return reflections;
    }
    const draftReceiverTokens = draftReflections.map((r) => r.receiverToken);

    // Reflections associated with a given event have identical start/end dates.
    const startDate = draftReflections[0].startDate;
    const endDate = draftReflections[0].endDate;

    const entriesByUser = await this.impactsService.getUsersEntries(
      draftReceiverTokens,
      startDate,
      endDate,
    );
    for (const reflection of draftReflections) {
      reflection.accomplishments =
        entriesByUser.get(reflection.receiverToken) ?? [];
    }
    return reflections;
  }

  async getCycleManagerReview(
    currentUser: ISessionUserSnapshot,
    reviewCycleToken: ReviewCycleToken,
    receiverToken: UserToken,
  ): Promise<IReflection | null> {
    const reflection = await this.repository.findOne({
      where: {
        organizationToken: currentUser.organizationToken,
        authorToken: currentUser.token,
        receiverToken,
        reviewCycleToken,
      },
      relations,
    });
    if (!reflection) {
      return null;
    }
    this.sanitizeReflection(reflection, currentUser);
    return reflection;
  }

  async getByReviewCycle(
    organizationToken: OrganizationToken,
    reviewCycleToken: ReviewCycleToken,
    options?: { giverToken?: UserToken; receiverToken?: UserToken },
  ): Promise<IReflection[]> {
    const reflections = await this.repository.find({
      where: {
        ...(options ?? {}),
        organizationToken,
        reviewCycleToken,
      },
      relations: ['author', 'receiver'],
    });
    for (const reflection of reflections) {
      this.sanitizeReflection(reflection);
    }
    return reflections;
  }

  async new(
    currentUser: ISessionUserSnapshot,
    request: NewReflectionRequest,
  ): Promise<NewReflectionResponse> {
    const token = Reflection.generateToken();
    const receiver = await this.usersService.getByToken(request.receiverToken);
    if (!receiver || !isManagerOf(receiver, currentUser.token)) {
      return null;
    }
    if (!request.accomplishmentTokens.every((token) => isImpactToken(token))) {
      return null;
    }

    const validatedData = await this.validateRequest({
      ...request,
      draft: false,
    });
    if (!validatedData) {
      return null;
    }
    const { tags } = validatedData;
    const entries = await this.impactsService.getImpactsByUser(
      request.accomplishmentTokens,
      receiver.token,
    );

    await this.dataSource.transaction(async (transactionalEntityManager) => {
      const repository = transactionalEntityManager.getRepository(Reflection);
      const reflection = await repository.save({
        token,
        organizationToken: currentUser.organizationToken,
        receiverToken: request.receiverToken,
        title: request.title,
        authorToken: currentUser.token,
        privateNote: request.privateNote,
        accomplishments: entries,
        textContext: request.textContext,
        tags,
        state: ReflectionState.SHARED,
        startDate: request.startDate,
        endDate: request.endDate,
        includePrivateNote: true,
        includeWork: true,
      });
      await this.upsertResponse(
        reflection,
        request.responses,
        transactionalEntityManager,
      );
    });
    const reflection = await this.getByToken(currentUser, token);
    await this.sendReflectionSharedNotification(reflection);

    return {
      reflection,
    };
  }

  async find(
    currentUser: ISessionUserSnapshot,
    token: ReflectionToken,
  ): Promise<GetReflectionResponse | null> {
    const reflection = await this.getByToken(currentUser, token);
    if (!reflection) {
      return null;
    }

    const questionSet = await this.questionSetsService.getByToken(
      reflection.questionSetToken ?? 'rqs_manager',
    );
    await this.questionsService.injectQuestions(reflection.responses);
    const entityTokens = reflection.responses.flatMap((r) => r.token);
    const reactions = await this.reactionsService.createReactionSummaryMap(
      entityTokens,
    );

    const canView = await this.canViewReflection(currentUser, reflection);
    if (!canView) {
      return null;
    }

    const counterpartResponses: Record<string, IReflectionResponse> = {};
    if (reflection.reviewCycleToken) {
      const isSelfReview = reflection.authorToken === reflection.receiverToken;
      const counterpart = await this.repository.findOne({
        where: {
          organizationToken: currentUser.organizationToken,
          reviewCycleToken: reflection.reviewCycleToken,
          receiverToken: reflection.receiverToken,
          authorToken: isSelfReview
            ? Not(reflection.receiverToken)
            : Equal(reflection.receiverToken),
        },
        relations: ['responses'],
      });
      if (counterpart) {
        await this.questionsService.injectQuestions(counterpart.responses);
        const counterpartQuestionSet =
          await this.questionSetsService.getByToken(
            counterpart.questionSetToken,
          );
        for (const question of questionSet.questions) {
          if (!question.counterpartQuestionToken) {
            continue;
          }
          const response = counterpart.responses.find(
            (r) => r.questionToken === question.counterpartQuestionToken,
          );
          if (response) {
            counterpartResponses[question.token] = response;
          } else if (counterpartQuestionSet) {
            const counterpartQuestion = counterpartQuestionSet.questions.find(
              (q) => q.token === question.counterpartQuestionToken,
            );
            if (counterpartQuestion) {
              counterpartResponses[question.token] = {
                questionToken: counterpartQuestion.token,
                question: counterpartQuestion,
              } as IReflectionResponse;
            }
          }
        }
      }
    }

    return { reflection, reactions, questionSet, counterpartResponses };
  }

  async canViewReflection(
    currentUser: ISessionUserSnapshot,
    reflection: IReflection,
  ): Promise<boolean> {
    const isShared = reflection.state === ReflectionState.SHARED;
    const isComplete = reflection.state === ReflectionState.COMPLETE;
    // Receivers of shared reflections can view them.
    if (reflection.receiverToken === currentUser.token && isShared) {
      return true;
    }
    // Authors of reflections can always view them regardless of state.
    if (reflection.authorToken === currentUser.token) {
      return true;
    }
    if (currentUser.role === UserRole.HR_ADMIN) {
      return true;
    }

    // Managers can view completed self reviews.
    if (
      reflection.authorToken === reflection.receiverToken &&
      isManagerOf(reflection.author, currentUser.token) &&
      isComplete
    ) {
      return true;
    }

    // Management chain can view their report's other manager reviews when
    // they are complete or shared.
    const isReport = await this.usersService.userReportsInto(
      reflection.receiver.token,
      currentUser.token,
    );
    if (isReport && (isComplete || isShared)) {
      return true;
    }
    return false;
  }

  async findOne(options: FindOneOptions<Reflection>) {
    const reflection = await this.repository.findOne(options);
    if (!reflection) {
      return null;
    }
    this.sanitizeReflection(reflection);
    return reflection;
  }

  async findMany(options: FindOneOptions<Reflection>) {
    const reflections = await this.repository.find(options);
    for (const reflection of reflections) {
      this.sanitizeReflection(reflection);
    }
    return reflections;
  }

  async countSelfReviews(where: FindOptionsWhere<Reflection>) {
    return await this.repository
      .createQueryBuilder()
      .where('"authorToken" = "receiverToken"')
      .andWhere({ reviewCycleToken: Not(IsNull()) })
      .andWhere(where)
      .getCount();
  }

  async countManagerReviews(where: FindOptionsWhere<Reflection>) {
    return await this.repository
      .createQueryBuilder()
      .where('"authorToken" != "receiverToken"')
      .andWhere({ reviewCycleToken: Not(IsNull()) })
      .andWhere(where)
      .getCount();
  }

  async receivedReflections(
    currentUser: ISessionUserSnapshot,
    targetUserToken: UserToken,
  ): Promise<IReflection[]> {
    const isTarget = currentUser.token === targetUserToken;
    const targetUser = isTarget
      ? currentUser
      : await this.usersService.getByToken(targetUserToken);
    if (!targetUser) {
      return [];
    }

    if (!isTarget && !isManagerOf(targetUser, currentUser.token)) {
      return [];
    }

    const base = {
      receiverToken: targetUser.token,
      organizationToken: targetUser.organizationToken,
    };
    const where: Array<FindOptionsWhere<Reflection>> = [];
    where.push({
      ...base,
      authorToken: currentUser.token,
      state: In([
        ReflectionState.DRAFT,
        ReflectionState.COMPLETE,
        ReflectionState.SHARED,
      ]),
    });
    if (isTarget) {
      where.push({
        ...base,
        state: Equal(ReflectionState.SHARED),
      });
    } else {
      // The current user is the manager if they aren't the target.
      where.push({
        ...base,
        authorToken: targetUserToken,
        state: In([ReflectionState.SHARED]),
      });
    }
    const reflections = await this.repository.find({
      where,
      relations,
      order: { createdDate: 'DESC' },
    });
    for (const reflection of reflections) {
      if (reflection.authorToken !== currentUser.token) {
        reflection.privateNote = '';
      }

      await this.questionsService.injectQuestions(reflection.responses);
    }
    return reflections;
  }

  // True if the reflection was released, false if the reflection was already released.
  async releaseReflection(reflection: Reflection): Promise<boolean> {
    if (reflection.state === ReflectionState.COMPLETE) {
      const now = new Date();
      reflection.sharedDate = now;
      reflection.updatedDate = now;
      reflection.state = ReflectionState.SHARED;
      await this.repository.save(reflection);
      return true;
    }
    return false;
  }

  async assignAuthor(
    token: ReflectionToken,
    organizationToken: OrganizationToken,
    newAuthorToken: UserToken,
    dueDate?: Date,
    transactionalEntityManager?: TransactionalEntityManager,
  ) {
    const repository =
      transactionalEntityManager.getRepository(Reflection) ?? this.repository;
    const reflection = await repository.findOneBy({
      token,
      organizationToken,
    });

    await this.tasksService.deleteReflectionTask(
      reflection,
      transactionalEntityManager,
    );

    reflection.authorToken = newAuthorToken;
    await repository.save(reflection);
    await this.tasksService.createReflectionTasks(
      [reflection],
      dueDate,
      transactionalEntityManager,
    );
  }

  async update(
    currentUser: ISessionUserSnapshot,
    token: ReflectionToken,
    request: UpdateReflectionRequest,
    source: EventSource,
  ): Promise<UpdateReflectionResponse | null> {
    if (!isReflectionToken(token)) {
      return null;
    }
    // By calling `getByToken` we ensure we have the entries we might need to persist
    // if this update call is sharing the reflection.
    // If the Reflection is in a draft state, we fetch the associated entries dynamically based on the dates.
    // If the Reflection is in a shared state, the associated entries are persisted and we load the `accomplishments` relation.
    // When we change state from `DRAFT` -> `COMPLETED`, we persist the association with the entries.
    const loadedReflection = await this.getByToken(currentUser, token);
    if (!loadedReflection) {
      return null;
    }

    const isSelfReview =
      loadedReflection.authorToken === loadedReflection.receiverToken;
    const templateToken = loadedReflection.questionSetToken ?? 'rqs_manager';
    const questionSet = await this.questionSetsService.getByToken(
      templateToken,
    );
    const requiredQuestionTokens = questionSet.questions
      .filter((q) => !isQuestionLabel(q) && q.required)
      .map((q) => q.token);

    const now = new Date();
    const transactionData = await this.dataSource.transaction(
      async (transactionalEntityManager) => {
        const repository =
          transactionalEntityManager?.getRepository(Reflection);
        const reflection = await repository.findOne({
          where: {
            authorToken: currentUser.token,
            organizationToken: currentUser.organizationToken,
            token,
          },
          relations: ['receiver'],
        });
        if (!reflection) {
          return null;
        }
        if (!reflection.canEdit) {
          return null;
        }
        if (
          (reflection.state === ReflectionState.SHARED ||
            reflection.state === ReflectionState.COMPLETE) &&
          request.draft
        ) {
          return null;
        }
        if (request.responses.length > questionSet.questions.length) {
          return null;
        }
        if (!request.draft) {
          for (const requiredQuestionToken of requiredQuestionTokens) {
            const response = request.responses.find(
              (r) => r.questionToken == requiredQuestionToken,
            );
            if (!response) {
              return null;
            }
            if (isTextResponse(response) && !response.content?.trim()) {
              return null;
            }
            if (isRatingResponse(response) && !response.rating) {
              return null;
            }
            if (isMultipleChoiceResponse(response) && !response.rating) {
              return null;
            }
          }
        }

        // We always explicitly set `updatedDate` because
        // if only responses to questions are modified
        // the root `Reflection` entity is not modified at all.
        // We also want to make sure if we set `sharedDate` it matches
        // `updatedDate` exactly since if TypeORM sets this for us
        // it will be slightly greater than `sharedDate` since the hook
        // happens later. Which would cause us to show the reflection as
        // edited incorrectly since sharedDate < updatedDate.
        reflection.updatedDate = now;
        const isComplete =
          !request.draft && reflection.state === ReflectionState.DRAFT;
        const isShared =
          isComplete && (isSelfReview || !reflection.reviewCycleToken);
        const validatedData = await this.validateRequest(request);
        if (!validatedData) {
          return null;
        }
        const { tags } = validatedData;
        reflection.textContext = request.textContext ?? '';
        reflection.privateNote = request.privateNote ?? '';
        reflection.tags = tags;
        if (isComplete) {
          // If a reflection is SHARED it's also been completed,
          // so we set `completedDate` even if we skip straight
          // to SHARED.
          reflection.completedDate = now;
          if (isShared) {
            reflection.state = ReflectionState.SHARED;
            reflection.sharedDate = now;
          } else {
            reflection.state = ReflectionState.COMPLETE;
          }
          reflection.accomplishments = loadedReflection.accomplishments;
          await this.tasksService.completeReflectionTask(
            reflection,
            transactionalEntityManager,
          );
          await this.eventsService.record(
            createReflectionCompleteEvent(
              source,
              reflection.organizationToken,
              reflection.authorToken,
              reflection.receiverToken,
              reflection.token,
              reflection.reviewCycleToken,
            ),
            transactionalEntityManager,
          );
        }
        await this.upsertResponse(
          reflection,
          request.responses,
          transactionalEntityManager,
        );
        await repository.save(reflection);
        if (isShared) {
          return { shouldNotify: true, receiver: reflection.receiver };
        }
        return { shouldNotify: false };
      },
    );
    if (!transactionData) {
      return null;
    }

    const { shouldNotify, receiver } = transactionData;
    if (shouldNotify) {
      const isSelfReflection =
        loadedReflection.authorToken === loadedReflection.receiverToken;
      // We fetch the reflection from the PoV of the receiver of the notification
      // to ensure the private note / any future sensitive data could ever get leaked.
      if (isSelfReflection) {
        const manager = await this.usersService.getPrimaryManagerOf(
          loadedReflection.author,
        );
        if (!manager) {
          return {};
        }

        const updatedReflection = await this.getByToken(manager, token);
        await this.sendSelfReflectionSharedNotification(updatedReflection);
      } else {
        const updatedReflection = await this.getByToken(receiver, token);
        await this.sendReflectionSharedNotification(updatedReflection);
      }
    }

    return {};
  }

  // Creates a task when `dueDate` is set
  async createReflections(
    specs: ReflectionSpec[],
    transactionalEntityManager: TransactionalEntityManager,
    dueDate?: Date,
  ): Promise<IReflection[]> {
    const reflections = specs.map((spec) =>
      this.repository.create({
        ...spec,
        token: Reflection.generateToken(),
        privateNote: '',
        textContext: '',
        tags: [],
        state: ReflectionState.DRAFT,
      }),
    );
    const repository = transactionalEntityManager.getRepository(Reflection);
    const savedReflections = await repository.save(reflections);
    if (dueDate) {
      await this.tasksService.createReflectionTasks(
        savedReflections,
        dueDate /* dueDate */,
        transactionalEntityManager,
      );
    }

    return savedReflections;
  }

  async sendCommentReceivedNotification(
    token: ReflectionResponseToken,
    comment: IComment,
  ) {
    const response = await this.responseRepository.findOne({
      where: { token },
      relations: ['reflection'],
    });
    if (response.reflection.state !== ReflectionState.SHARED) {
      return;
    }

    const isCycleReview = !!response.reflection.reviewCycleToken;

    if (isCycleReview) {
      await this.sendCycleReviewCommentReceivedNotification(
        response.reflection,
        comment,
      );
    } else {
      await this.sendLegacyReflectionCommentReceivedNotification(
        response.reflection,
        comment,
      );
    }
  }

  async exportCycleResponses(reviewCycle: IReviewCycle) {
    const reflections = await this.repository.find({
      where: {
        reviewCycleToken: Equal(reviewCycle.token),
      },
      relations: { responses: true },
    });
    const userTokens = reflections.flatMap((item) => [
      item.receiverToken,
      item.authorToken,
    ]);
    const userNameMap = await this.usersService.createUserTokenNameMap(
      userTokens,
    );
    const selfQuestionSet = await this.questionSetsService.getByToken(
      reviewCycle.selfReflectionQuestionSetToken,
    );
    const selfReflections = reflections.filter(
      (reflection) => !isManagerReflection(reflection),
    );
    const selfResponseRows = selfReflections.flatMap((reflection) =>
      createExportResponseRows(
        `Self ${capitalize(reflection.productName)}`,
        selfQuestionSet,
        reflection.responses,
        reflection.receiverToken,
        reflection.authorToken,
        userNameMap,
        reflection.completedDate,
      ),
    );

    const managerQuestionSet = await this.questionSetsService.getByToken(
      reviewCycle.managerReflectionQuestionSetToken,
    );
    const managerReflections = reflections.filter((reflection) =>
      isManagerReflection(reflection),
    );
    const managerResponseRows = managerReflections.flatMap((reflection) =>
      createExportResponseRows(
        `Manager ${capitalize(reflection.productName)}`,
        managerQuestionSet,
        reflection.responses,
        reflection.receiverToken,
        reflection.authorToken,
        userNameMap,
        reflection.completedDate,
      ),
    );

    return [...selfResponseRows, ...managerResponseRows];
  }

  private async sendCycleReviewCommentReceivedNotification(
    reflection: IReflection,
    comment: IComment,
  ) {
    const skipManagerCycleNotifications =
      await this.featuresService.booleanValue(
        Feature.SKIP_MANAGER_CYCLE_NOTIFICATIONS,
        reflection.organizationToken,
      );

    const product = productDetails(reflection.productName);
    const isSelfReview = reflection.authorToken === reflection.receiverToken;

    const actions: KnownBlock = {
      type: 'actions',
      elements: [
        {
          type: 'button',
          text: {
            type: 'plain_text',
            text: 'View in Flint',
            emoji: true,
          },
          url: this.reflectionUrl(reflection.token),
        },
      ],
    };

    const isAuthor = comment.authorToken === reflection.authorToken;
    const isReceiverManager = isSelfReview ? isAuthor : !isAuthor;
    if (skipManagerCycleNotifications && isReceiverManager) {
      return false;
    }

    if (isSelfReview) {
      // For self reviews the author and receiver are the same, so when can load either.
      const reflectionAuthor = await this.usersService.getOrganizationUser(
        reflection.authorToken,
        reflection.organizationToken,
      );
      const commentAuthor = await this.usersService.getOrganizationUser(
        comment.authorToken,
        reflection.organizationToken,
      );

      const commentReceiver = isAuthor
        ? await this.usersService.getPrimaryManagerOf(reflectionAuthor)
        : reflectionAuthor;
      await this.slackNotificationsService.sendNotification(
        commentReceiver,
        [
          markdownBlock(
            `:inbox_tray: ${commentAuthor.name} left a comment on ${
              commentReceiver.token === reflection.authorToken
                ? 'your'
                : 'their'
            } self ${product.lowerCase}\n${reflection.title}`,
          ),
          actions,
        ],
        NotificationType.SELF_REVIEW_COMMENT_RECEIVED,
      );
    } else {
      const commentAuthorToken = isAuthor
        ? reflection.authorToken
        : reflection.receiverToken;
      const commentAuthor = await this.usersService.getOrganizationUser(
        commentAuthorToken,
        reflection.organizationToken,
      );

      const commentReceiverToken = isAuthor
        ? reflection.receiverToken
        : reflection.authorToken;
      const commentReceiver = await this.usersService.getOrganizationUser(
        commentReceiverToken,
        reflection.organizationToken,
      );

      await this.slackNotificationsService.sendNotification(
        commentReceiver,
        [
          markdownBlock(
            `:inbox_tray: ${commentAuthor.name} left a comment on ${
              commentReceiver.token === reflection.authorToken
                ? 'their'
                : 'your'
            } manager ${product.lowerCase}\n${reflection.title}`,
          ),
          actions,
        ],
        NotificationType.MANAGER_REVIEW_COMMENT_RECEIVED,
      );
    }
  }

  private async sendLegacyReflectionCommentReceivedNotification(
    reflection: IReflection,
    comment: IComment,
  ) {
    const isAuthor = comment.authorToken === reflection.authorToken;

    const commentAuthorToken = isAuthor
      ? reflection.authorToken
      : reflection.receiverToken;
    const commentAuthor = await this.usersService.getOrganizationUser(
      commentAuthorToken,
      reflection.organizationToken,
    );

    const commentReceiverToken = isAuthor
      ? reflection.receiverToken
      : reflection.authorToken;
    const commentReceiver = await this.usersService.getOrganizationUser(
      commentReceiverToken,
      reflection.organizationToken,
    );

    const blocks: KnownBlock[] = [
      markdownBlock(
        `:inbox_tray: ${commentAuthor.name} left a comment on your reflection:\n${reflection.title}`,
      ),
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
            url: this.reflectionUrl(reflection.token),
          },
        ],
      },
    ];
    await this.slackNotificationsService.sendNotification(
      commentReceiver,
      blocks,
      NotificationType.REFLECTION_COMMENT_RECEIVED,
    );
  }

  async updateEventReflection(
    {
      organizationToken,
      reflectionScheduleEventToken,
      reflection: updatedReflection,
      dueDate,
    }: UpdateEventReflectionsRequest,
    transactionalEntityManager: TransactionalEntityManager,
  ): Promise<void> {
    const repository = transactionalEntityManager.getRepository(Reflection);
    const reflections = await repository.find({
      where: {
        organizationToken,
        reflectionScheduleEventToken,
        state: ReflectionState.DRAFT,
      },
    });
    if (updatedReflection) {
      for (const reflection of reflections) {
        assign(reflection, updatedReflection);
      }
      await repository.save(reflections);
    }
    if (dueDate) {
      const reflectionTokens = reflections.map((r) => r.token);
      await this.tasksService.updateReflectionTasks(
        reflectionTokens,
        { dueDate },
        transactionalEntityManager,
      );
    }
  }

  async createReflectionSpec({
    reflectionScheduleEventToken,
    title,
    startDate,
    endDate,
    manager,
    reportToken,
  }: {
    reflectionScheduleEventToken: ReflectionScheduleEventToken;
    title: string;
    startDate: Date;
    endDate: Date;
    manager: IUser;
    reportToken: UserToken;
  }): Promise<ReflectionSpec> {
    const entries = await this.impactsService.getUserEntries(
      reportToken,
      startDate,
      endDate,
    );
    return {
      reflectionScheduleEventToken,
      title,
      organizationToken: manager.organizationToken,
      accomplishments: entries,
      authorToken: manager.token,
      receiverToken: reportToken,
      startDate,
      endDate,
      includeWork: true,
      includePrivateNote: true,
      questionSetToken: 'rqs_manager',
      productName: ProductName.REFLECTION,
    };
  }

  private async upsertResponse(
    reflection: Reflection,
    responses: ReflectionResponseInput[],
    transactionalEntityManager: TransactionalEntityManager,
  ) {
    const repository =
      transactionalEntityManager.getRepository(ReflectionResponse);
    const existingResponses = await repository.findBy({
      reflection: { token: reflection.token },
      organizationToken: reflection.organizationToken,
    });
    const existingResponsesByQuestion = groupBy(
      existingResponses,
      'questionToken',
    );
    const newResponses: ReflectionResponse[] = [];
    for (const response of responses) {
      const questionToken = response.questionToken;
      if (existingResponsesByQuestion[questionToken]) {
        if (isTextResponse(response)) {
          existingResponsesByQuestion[questionToken][0].content =
            response.content;
        } else if (isRankResponse(response)) {
          existingResponsesByQuestion[questionToken][0].ranking =
            response.ranking;
        } else {
          existingResponsesByQuestion[questionToken][0].rating =
            response.rating;
        }
      } else {
        const responseEntity: Partial<ReflectionResponse> = {
          token: ReflectionResponse.generateToken(),
          organizationToken: reflection.organizationToken,
          questionToken,
          content: null,
          rating: null,
          ranking: null,
          reflection,
        };
        if (isTextResponse(response)) {
          responseEntity.content = response.content;
        } else if (isRankResponse(response)) {
          responseEntity.ranking = response.ranking;
        } else {
          responseEntity.rating = response.rating;
        }

        newResponses.push(responseEntity as any);
      }
    }
    await repository.save([...existingResponses, ...newResponses]);
  }

  private async validateRequest(
    request: UpdateReflectionRequest,
  ): Promise<{ tags: ITag[] } | null> {
    const tagTokens = request.tags ?? [];
    if (tagTokens.some((t) => !isTagToken(t))) {
      return null;
    }
    const tags = await this.tagService.findTags(tagTokens);

    return { tags };
  }

  async getByToken(
    currentUser: ISessionUserSnapshot,
    token: ReflectionToken,
  ): Promise<IReflection | null> {
    if (!token) {
      return null;
    }

    const reflection = await this.repository.findOne({
      where: { organizationToken: currentUser.organizationToken, token },
      relations,
    });
    if (!reflection) {
      return null;
    }
    this.sanitizeReflection(reflection, currentUser);
    if (reflection.state === ReflectionState.DRAFT) {
      reflection.accomplishments = reflection.includeWork
        ? await this.impactsService.getUserEntries(
            reflection.receiverToken,
            reflection.startDate,
            reflection.endDate,
          )
        : [];
    }

    return reflection;
  }

  /*
   * Sanitizes reflection's private note. This mutates the reflection.
   */
  private sanitizeReflection(
    reflection: IReflection,
    currentUser?: ISessionUserSnapshot,
  ) {
    if (!currentUser || reflection.authorToken !== currentUser.token) {
      reflection.privateNote = '';
    }
    return reflection;
  }

  async delete(reflections: IReflection[]): Promise<void> {
    const reflectionTokens = reflections.map((r) => r.token);
    await this.repository.softRemove(reflections);
    await this.tasksService.deleteReflectionTasks({ reflectionTokens });
  }

  private async sendSelfReflectionSharedNotification(reflection: IReflection) {
    const skipManagerCycleNotifications =
      await this.featuresService.booleanValue(
        Feature.SKIP_MANAGER_CYCLE_NOTIFICATIONS,
        reflection.organizationToken,
      );
    if (skipManagerCycleNotifications) {
      return;
    }

    const manager = await this.usersService.getPrimaryManagerOf(
      reflection.author,
    );
    if (!manager) {
      return;
    }

    const product = productDetails(reflection.productName);
    const email: IEmailTemplateParams = {
      subject: `${reflection.receiver.name} has submitted their self ${product.lowerCase}`,
      message: `${reflection.receiver.name} has submitted their self ${product.lowerCase}.`,
      buttonText: 'View in Flint',
      buttonLink: this.reflectionUrl(reflection.token),
    };
    const blocks: KnownBlock[] = [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: email.message,
        },
      },
      {
        type: 'actions',
        elements: [
          {
            type: 'button',
            text: {
              type: 'plain_text',
              text: email.buttonText,
              emoji: true,
            },
            url: email.buttonLink,
          },
        ],
      },
    ];
    await this.userNotificationsService.send({
      recipient: manager,
      slack: blocks,
      email,
      type: NotificationType.SELF_REFLECTION_RECEIVED,
    });
  }

  private async sendReflectionSharedNotification(reflection: IReflection) {
    const message = `${reflection.author.name} shared a new reflection on your work:\n${reflection.title}`;
    const blocks: KnownBlock[] = [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: message,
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
            url: this.reflectionUrl(reflection.token),
          },
        ],
      },
    ];
    await this.slackNotificationsService.sendNotification(
      reflection.receiver,
      blocks,
      NotificationType.REFLECTION_RECEIVED,
    );
  }

  reflectionUrl(token: ReflectionToken): string {
    return `${this.flintWebUrl}/reflections/${token}`;
  }

  private get flintWebUrl() {
    return this.configService.get('FLINT_WEB_URL');
  }
}

export function editReflectionUrl(token: ReflectionToken): string {
  return `${process.env.FLINT_WEB_URL}/reflections/${token}/edit`;
}

export function reflectionUrl(token: ReflectionToken): string {
  return `${process.env.FLINT_WEB_URL}/reflections/${token}`;
}

export interface UpdateEventReflectionsRequest {
  organizationToken: OrganizationToken;
  reflectionScheduleEventToken: ReflectionScheduleEventToken;
  reflection?: Pick<IReflection, 'title' | 'startDate' | 'endDate'>;
  dueDate?: ITask['dueDate'];
}

export type ReflectionSpec = Required<
  Pick<
    Reflection,
    | 'title'
    | 'organizationToken'
    | 'accomplishments'
    | 'authorToken'
    | 'receiverToken'
    | 'startDate'
    | 'endDate'
    | 'questionSetToken'
    | 'includeWork'
    | 'includePrivateNote'
    | 'productName'
  >
> &
  Partial<
    Pick<Reflection, 'reflectionScheduleEventToken' | 'reviewCycleToken'>
  >;
