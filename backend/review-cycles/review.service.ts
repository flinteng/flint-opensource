import { ISessionUserSnapshot } from '@backend/auth/session_user';
import { TransactionalEntityManager } from '@backend/common/typeorm';
import { FeaturesService } from '@backend/features/features.service';
import { ImpactsService } from '@backend/impacts/impacts.service';
import { QuestionSetsService } from '@backend/question_sets/question_sets.service';
import { QuestionsService } from '@backend/questions/questions.service';
import { ReactionsService } from '@backend/reactions/reactions.service';
import {
  ReflectionSpec,
  ReflectionsService,
} from '@backend/reflections/reflections.service';
import { TasksService } from '@backend/tasks/tasks.service';
import { UserNotificationsService } from '@backend/user-notifications/user-notifications.service';
import { UsersService } from '@backend/users/users.service';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EventSource } from '@shared/events';
import { Feature } from '@shared/features';
import { mapByToken } from '@shared/mapByToken';
import { NotificationType } from '@shared/notitifications';
import { possessive } from '@shared/possessive';
import {
  IReflection,
  ReflectionState,
  ReflectionToken,
  isManagerReflection,
} from '@shared/reflections';
import {
  GetManagerReviewResponse,
  IReviewCycle,
  ReconcileManagerReviewsResponse,
  ReviewCycleToken,
  UpdateCycleReflectionRequest,
  UpdateCycleReflectionResponse,
} from '@shared/review-cycles';
import { IUser, OrganizationToken, UserToken } from '@shared/types';
import { hasManager, isManagerOf } from '@shared/users';
import { addDays, subWeeks } from 'date-fns';
import { DataSource, Raw, Repository } from 'typeorm';

import { renderManagerReflectionCreated } from './cycle-reflection.slack';
import { renderShareReminder } from './notifications';
import { ReviewCycle } from './review-cycle.entity';

@Injectable()
export class ReviewsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly usersService: UsersService,
    private readonly reflectionsService: ReflectionsService,
    @InjectRepository(ReviewCycle)
    private readonly reviewCycles: Repository<ReviewCycle>,
    private readonly userNotificationsService: UserNotificationsService,
    private readonly reactionsService: ReactionsService,
    private readonly featuresService: FeaturesService,
    private readonly impactsService: ImpactsService,
    private readonly tasksService: TasksService,
    private readonly questionsService: QuestionsService,
    private readonly questionSetService: QuestionSetsService,
  ) {}

  async closeReviews(request: {
    reflectionTokens: ReflectionToken[];
    organizationToken: OrganizationToken;
    em: TransactionalEntityManager;
    undo: boolean;
  }): Promise<void> {
    const { reflectionTokens, organizationToken, em, undo } = request;
    await this.reflectionsService.preventEdits({
      reflectionTokens,
      organizationToken,
      em,
      undo,
    });
    await this.tasksService.deleteReflectionTasks({
      reflectionTokens,
      em,
      undo,
    });
  }

  async getUserManagerReview(
    currentUser: ISessionUserSnapshot,
    reviewCycleToken: ReviewCycleToken,
    receiverToken: UserToken,
  ): Promise<GetManagerReviewResponse> {
    const includeEntries = await this.featuresService.booleanValue(
      Feature.SHOW_RECENT_JOURNAL_ENTRIES_IN_REVIEW,
      currentUser.organizationToken,
    );
    const review = await this.getManagerReview(
      reviewCycleToken,
      receiverToken,
      {
        withResponses: true,
        withReviewCycle: true,
      },
    );

    if (!review) {
      throw new NotFoundException();
    }
    const canView = await this.reflectionsService.canViewReflection(
      currentUser,
      review,
    );
    if (!canView) {
      throw new NotFoundException();
    }

    if (review.reviewCycleToken !== reviewCycleToken) {
      throw new BadRequestException();
    }

    const questionSet = await this.questionSetService.getByToken(
      review.questionSetToken,
    );
    await this.questionsService.injectQuestions(review.responses);
    const entityTokens = review.responses.flatMap((r) => r.token);
    const reactions = await this.reactionsService.createReactionSummaryMap(
      entityTokens,
    );

    const counterPartReview = await this.getSelfReview(
      reviewCycleToken,
      receiverToken,
      {
        withResponses: true,
      },
    );

    const recentJournalEntries =
      includeEntries &&
      review.reviewCycle?.managerReviewStartDate &&
      review.reviewCycle.managerReviewEndDate
        ? await this.impactsService.getUserEntries(
            review.receiverToken,
            subWeeks(review.reviewCycle.managerReviewStartDate, 8),
            addDays(review.reviewCycle.managerReviewEndDate, 1),
          )
        : undefined;

    const counterpartResponses = {};
    if (!counterPartReview) {
      return {
        review,
        reactions,
        counterpartResponses,
        recentJournalEntries,
        questionSet,
      };
    }

    await this.questionsService.injectQuestions(counterPartReview.responses);
    const counterpartQuestionSet = await this.questionSetService.getByToken(
      counterPartReview.questionSetToken,
    );
    for (const question of questionSet.questions) {
      if (!question.counterpartQuestionToken) {
        continue;
      }
      const response = counterPartReview.responses.find(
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
          };
        }
      }
    }

    return {
      review,
      reactions,
      counterpartResponses,
      recentJournalEntries,
      questionSet,
    };
  }

  async getSelfReview(
    reviewCycleToken: ReviewCycleToken,
    userToken: UserToken,
    options?: { withResponses?: boolean; withReviewCycle?: boolean },
  ): Promise<IReflection | null> {
    const reflection = await this.reflectionsService.findOne({
      where: {
        reviewCycleToken,
        receiverToken: userToken,
        authorToken: userToken,
      },
      relations: {
        author: true,
        receiver: true,
        responses: options?.withResponses,
        reviewCycle: options?.withReviewCycle,
      },
    });
    await this.questionsService.injectQuestions(reflection?.responses);
    return reflection;
  }

  async getManagerReview(
    reviewCycleToken: ReviewCycleToken,
    userToken: UserToken,
    options?: { withResponses?: boolean; withReviewCycle?: boolean },
  ) {
    const reflection = await this.reflectionsService.findOne({
      where: {
        reviewCycleToken,
        receiverToken: userToken,
        authorToken: Raw((alias) => `${alias} <> "receiverToken"`),
      },
      relations: {
        author: true,
        receiver: true,
        responses: options?.withResponses,
        reviewCycle: options?.withReviewCycle,
      },
    });
    await this.questionsService.injectQuestions(reflection?.responses);
    return reflection;
  }

  private async getManagerReviews(
    organizationToken: OrganizationToken,
    reviewCycleToken: ReviewCycleToken,
  ): Promise<IReflection[]> {
    const reflections = await this.reflectionsService.findMany({
      where: {
        organizationToken,
        reviewCycleToken,
        receiverToken: Raw((alias) => `${alias} <> "authorToken"`),
      },
      relations: {
        author: true,
        receiver: true,
      },
    });
    for (const reflection of reflections) {
      await this.questionsService.injectQuestions(reflection?.responses);
    }

    return reflections;
  }

  // Returns true if manager review was released, false otherwise.
  async releaseReview(
    reviewCycleToken: ReviewCycleToken,
    userToken: UserToken,
  ): Promise<boolean> {
    const managerReflection = await this.getManagerReview(
      reviewCycleToken,
      userToken,
    );
    const managerReviewReleased = managerReflection
      ? await this.reflectionsService.releaseReflection(managerReflection)
      : false;

    return managerReviewReleased;
  }

  async isManagerReviewReleased(
    reviewCycleToken: ReviewCycleToken,
    userToken: UserToken,
  ): Promise<boolean> {
    const managerReflection = await this.getManagerReview(
      reviewCycleToken,
      userToken,
    );
    return !!managerReflection?.sharedDate;
  }

  async reconcileManagerReviews(
    currentUser: ISessionUserSnapshot,
    reviewCycleToken: ReviewCycleToken,
    dryRun: boolean,
  ): Promise<ReconcileManagerReviewsResponse> {
    const reviewCycle = await this.reviewCycles.findOneBy({
      token: reviewCycleToken,
      organizationToken: currentUser.organizationToken,
    });
    if (!reviewCycle) {
      throw new NotFoundException();
    }

    const reviews = await this.getManagerReviews(
      currentUser.organizationToken,
      reviewCycleToken,
    );
    const changes = [];
    const userMap = new Map<UserToken, IUser>();
    await this.dataSource.transaction(async (transactionalEntityManager) => {
      for (const review of reviews) {
        // No more manager. Do nothing.
        if (!hasManager(review.receiver)) {
          changes.push(
            `${review.receiver.name} no longer has a manager. Keeping existing manager review.`,
          );
          continue;
        }
        // Manager changed.
        if (!isManagerOf(review.receiver, review.authorToken)) {
          if (review.state === ReflectionState.DRAFT) {
            const newManager = await this.usersService.getPrimaryManagerOf(
              review.receiver,
            );
            userMap.set(newManager.token, newManager);
            changes.push(
              `${possessive(review.receiver.name)} manager changed from ${
                review.author.name
              } to ${newManager.name}. Draft review assigned to new manager.`,
            );
            if (!dryRun) {
              await this.reflectionsService.assignAuthor(
                review.token,
                review.organizationToken,
                newManager.token,
                reviewCycle.managerReviewEndDate,
                transactionalEntityManager,
              );
            }
          } else if (
            review.state === ReflectionState.COMPLETE ||
            review.state === ReflectionState.SHARED
          ) {
            changes.push(
              `${possessive(
                review.receiver.name,
              )} manager changed, but review is ${
                review.state
              } so review will not be changed.`,
            );
          }
        }
      }
    });
    return { changes };
  }

  async updateCycleReflection(
    currentUser: ISessionUserSnapshot,
    token: ReflectionToken,
    request: UpdateCycleReflectionRequest,
    source: EventSource,
  ): Promise<UpdateCycleReflectionResponse | null> {
    const originalReflection = await this.reflectionsService.getByToken(
      currentUser,
      token,
    );
    if (!originalReflection?.reviewCycleToken) {
      return null;
    }

    const reviewCycle = await this.reviewCycles.findOneBy({
      organizationToken: currentUser.organizationToken,
      token: originalReflection.reviewCycleToken,
    });
    if (!reviewCycle) {
      // Orphaned reflections shouldn't be updatable.
      return null;
    }

    const response = await this.reflectionsService.update(
      currentUser,
      token,
      request,
      source,
    );
    if (!response) {
      return null;
    }

    const updatedReflection = await this.reflectionsService.getByToken(
      currentUser,
      token,
    );
    if (!updatedReflection) {
      // Reflection was deleted while updating.
      return null;
    }
    if (
      isManagerReflection(updatedReflection) &&
      originalReflection.state === ReflectionState.DRAFT &&
      updatedReflection.state === ReflectionState.COMPLETE
    ) {
      const disableCycleRelease = await this.featuresService.booleanValue(
        Feature.DISABLE_CYCLE_RELEASE,
        currentUser.organizationToken,
      );
      if (!disableCycleRelease) {
        await this.userNotificationsService.send({
          recipient: updatedReflection.author,
          ...renderShareReminder(updatedReflection.receiver, reviewCycle),
          type: NotificationType.MANAGER_REFLECTION_RELEASE_REMINDER,
        });
      }
    }
    return response;
  }

  async startManagerReviews(reviewCycle: IReviewCycle, participants: IUser[]) {
    const participantsWithManager = participants.filter(hasManager);
    const authorsByToken = new Map<UserToken, IUser>();
    const participantsByToken = mapByToken<IUser, UserToken>(
      participantsWithManager,
    );
    const now = new Date();
    const specs: ReflectionSpec[] = [];
    for (const participant of participantsWithManager) {
      const manager = await this.usersService.getPrimaryManagerOf(participant);
      authorsByToken.set(manager.token, manager);
      specs.push({
        title: reviewCycle.name,
        organizationToken: reviewCycle.organizationToken,
        accomplishments: [],
        authorToken: manager.token,
        receiverToken: participant.token,
        startDate: now,
        endDate: now,
        reviewCycleToken: reviewCycle.token,
        includeWork: false,
        includePrivateNote: false,
        questionSetToken: reviewCycle.managerReflectionQuestionSetToken,
        productName: reviewCycle.managerReviewProductName,
      });
    }

    const reflections = await this.dataSource.transaction(
      async (transactionalEntityManager) => {
        if (!reviewCycle.managerReflectionCycleStarted) {
          reviewCycle.managerReflectionCycleStarted = new Date();
          await transactionalEntityManager
            .getRepository(ReviewCycle)
            .save(reviewCycle);
        }
        return await this.reflectionsService.createReflections(
          specs,
          transactionalEntityManager,
          reviewCycle.managerReviewEndDate,
        );
      },
    );
    const skipManagerNotification = await this.featuresService.booleanValue(
      Feature.SKIP_MANAGER_CYCLE_NOTIFICATIONS,
      reviewCycle.organizationToken,
    );
    if (skipManagerNotification) {
      return;
    }

    const webOnlyManagerReviews = await this.featuresService.booleanValue(
      Feature.WEB_ONLY_MANAGER_REVIEWS,
      reviewCycle.organizationToken,
    );
    const webOnlyReviews = await this.featuresService.booleanValue(
      Feature.WEB_ONLY_REVIEWS,
      reviewCycle.organizationToken,
    );
    for (const reflection of reflections) {
      await this.userNotificationsService.send({
        recipient: authorsByToken.get(reflection.authorToken),
        ...renderManagerReflectionCreated(
          reflection,
          participantsByToken.get(reflection.receiverToken).name,
          reviewCycle.managerReviewEndDate,
          webOnlyManagerReviews || webOnlyReviews,
        ),
        type: NotificationType.REFLECTION_CREATED,
      });
    }
  }
}
