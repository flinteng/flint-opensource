/* eslint-disable @typescript-eslint/return-await */
import { AccessService } from '@backend/access/access.service';
import {
  ICustomerUserSnapshot,
  ISessionUserSnapshot,
} from '@backend/auth/session_user';
import {
  ArrayNotEmpty,
  TransactionalEntityManager,
} from '@backend/common/typeorm';
import { FeaturesService } from '@backend/features/features.service';
import { FeedbackService } from '@backend/feedback/feedback.service';
import { FeedbackRequest } from '@backend/feedback/feedback_request.entity';
import { FeedbackRequestService } from '@backend/feedback/feedback_request.service';
import { ReviewCycleBatchEventJobData } from '@backend/job_queues/ReviewCycleBatchEventScheduler';
import { ReviewCycleEventJobData } from '@backend/job_queues/ReviewCycleEventScheduler';
import { OrganizationsService } from '@backend/organizations/organizations.service';
import { PeerReviewsService } from '@backend/peer-reviews/peer-reviews.service';
import { QuestionSetsService } from '@backend/question_sets/question_sets.service';
import {
  ReflectionSpec,
  ReflectionsService,
} from '@backend/reflections/reflections.service';
import { ScheduledEventsService } from '@backend/scheduled_events/scheduled_events.service';
import { SlackNotificationsService } from '@backend/slack/notifications/slack_notifications.service';
import { TasksService } from '@backend/tasks/tasks.service';
import { UpwardReviewsService } from '@backend/upward-reviews/upward-reviews.service';
import { UserNotificationsService } from '@backend/user-notifications/user-notifications.service';
import { UsersService } from '@backend/users/users.service';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createUserMap } from '@shared/createUserTokenNameMap';
import { Feature } from '@shared/features';
import { mapByToken } from '@shared/mapByToken';
import { NotificationType } from '@shared/notitifications';
import { QuestionSetToken } from '@shared/questionSets';
import {
  IReflection,
  ReflectionState,
  isManagerReflection,
  productDetails,
} from '@shared/reflections';
import {
  DashboardRowFilter,
  IPeerReview,
  IPeerReviewRowInfo,
  IReviewCycle,
  IReviewCycleBatchEvent,
  IReviewCycleDashboardRow,
  IReviewCycleParticipantSummary,
  IReviewCycleStatus,
  IReviewCycleTeamSummary,
  IReviewCycleUserDashboardRow,
  IReviewCycleUserDashboardSummary,
  IUpwardFeedbacRowInfo,
  IUpwardReview,
  ReviewCycleBatchEventToken,
  ReviewCycleComponentType,
  ReviewCycleEventType,
  ReviewCycleToken,
  ScheduleMode,
  ShareMode,
  Trigger,
  UpdateReviewCycleNotificationsRequest,
  emptyTeamSummary,
  isReleasable,
} from '@shared/review-cycles';
import {
  IAutoScheduledEvent,
  IAutoScheduledEventUpdate,
  ScheduledEventType,
} from '@shared/scheduled_event';
import { date } from '@shared/timezones';
import {
  CUSTOMER_ADMIN_ROLES,
  CUSTOMER_USER_ROLES,
  FeedbackType,
  ISearchResults,
  IUser,
  OrganizationToken,
  TaskType,
  UserToken,
  isUserToken,
} from '@shared/types';
import { isManagerOf } from '@shared/users';
import { format, isEqual } from 'date-fns';
import { assign, groupBy, omit, partition, sortBy } from 'lodash';
import pluralize from 'pluralize';
import {
  ArrayContains,
  DataSource,
  EntityManager,
  Equal,
  FindOneOptions,
  FindOptionsWhere,
  In,
  IsNull,
  Not,
  Repository,
} from 'typeorm';

import { cloneReviewCycleModules } from './cloneReviewCycleModules';
import { createReviewCycleStatus } from './createReviewCycleStatus';
import {
  renderManagerReflectionOverdue,
  renderManagerReflectionReminder,
  renderSelfReflectionCreated,
  renderSelfReflectionOverdue,
  renderSelfReflectionReminder,
} from './cycle-reflection.slack';
import { cycleEndDate } from './cycleEndDate';
import { cycleStartDate } from './cycleStartDate';
import { generateExportResponsesCsv } from './generateExportResponsesCsv';
import { IReviewCycleEventDate, groupByDate } from './groupByDate';
import { isEqualDateOrDateString } from './isEqualDateOrDateString';
import {
  renderReviewCycleStarted,
  renderReviewsShared,
  renderShareReminder,
} from './notifications';
import { ReviewCycleBatchEvent } from './review-cycle-batch-event.entity';
import { ReviewCycleEvent } from './review-cycle-event.entity';
import { ReviewCycle } from './review-cycle.entity';
import { ReviewsService } from './review.service';
import {
  cycleStartEventDates,
  getReleaseDate,
  managerReviewEventDates,
  peerEventDates,
  releaseEventDates,
  selfReviewEventDates,
  upwardEventDates,
} from './scheduling';

const DEFAULT_NOTIFICATION_HOUR = 9;

@Injectable()
export class ReviewCyclesService {
  private readonly logger = new Logger(ReviewCyclesService.name);
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(ReviewCycle)
    private readonly reviewCycles: Repository<ReviewCycle>,
    @InjectRepository(ReviewCycleBatchEvent)
    private readonly reviewCycleBatchEvents: Repository<ReviewCycleBatchEvent>,
    private readonly usersService: UsersService,
    private readonly peerReviewsService: PeerReviewsService,
    private readonly upwardReviewsService: UpwardReviewsService,
    private readonly reflectionsService: ReflectionsService,
    private readonly userNotificationsService: UserNotificationsService,
    private readonly feedbackRequestService: FeedbackRequestService,
    private readonly feedbackService: FeedbackService,
    private readonly tasksService: TasksService,
    private readonly scheduledEventsService: ScheduledEventsService,
    private readonly reviewsService: ReviewsService,
    private readonly featuresService: FeaturesService,
    private readonly questionSetsService: QuestionSetsService,
    private readonly organizationsService: OrganizationsService,
    private readonly slackNotificationsService: SlackNotificationsService,
    private readonly accessService: AccessService,
  ) {}

  listAll(organizationToken: OrganizationToken) {
    return this.reviewCycles.find({
      where: { organizationToken },
      relations: {
        participants: true,
      },
      order: { createdDate: 'DESC' },
    });
  }

  async listRelevantCycles(
    currentUser: ISessionUserSnapshot,
    userToken?: UserToken,
    participantOnly?: boolean,
  ) {
    if (currentUser.token !== userToken) {
      await this.accessService.assertUserReadAccess(
        userToken,
        currentUser.token,
      );
    }
    const whereClause = new Array<FindOptionsWhere<ReviewCycle>>();
    if (!participantOnly) {
      whereClause.push({
        organizationToken: currentUser.organizationToken,
        participants: { managerTokens: ArrayContains([userToken]) },
        startedDate: Not(IsNull()),
      });
    }
    whereClause.push({
      organizationToken: currentUser.organizationToken,
      participants: { token: userToken },
      startedDate: Not(IsNull()),
    });

    return this.reviewCycles.find({
      where: whereClause,
      relations: {
        participants: true,
      },
      order: { createdDate: 'DESC' },
    });
  }

  createCycle(name: string, organizationToken: OrganizationToken) {
    return this.dataSource.transaction(async (em) => {
      return this.createCycleInternal(name, organizationToken, em);
    });
  }

  private async createCycleInternal(
    name: string,
    organizationToken: OrganizationToken,
    entityManager: EntityManager,
  ) {
    const reviewCycles = await entityManager.getRepository(ReviewCycle);
    const token = ReviewCycle.generateToken();
    const { token: peerReviewTemplateToken } =
      await this.questionSetsService.createCycleQuestionSet(
        organizationToken,
        entityManager,
      );
    const { token: upwardReviewQuestionSetToken } =
      await this.questionSetsService.createCycleQuestionSet(
        organizationToken,
        entityManager,
      );
    const { token: selfReflectionQuestionSetToken } =
      await this.questionSetsService.createCycleQuestionSet(
        organizationToken,
        entityManager,
      );
    const { token: managerReflectionQuestionSetToken } =
      await this.questionSetsService.createCycleQuestionSet(
        organizationToken,
        entityManager,
      );
    const enableNewCycleScheduling = await this.featuresService.booleanValue(
      Feature.ENABLE_NEW_CYCLE_SCHEDULING,
      organizationToken,
    );
    const scheduleMode = enableNewCycleScheduling
      ? ScheduleMode.UNSCHEDULED
      : ScheduleMode.SCHEDULED;

    await reviewCycles.insert({
      token,
      organizationToken,
      name,
      peerReviewTemplateToken,
      upwardReviewQuestionSetToken,
      selfReflectionQuestionSetToken,
      managerReflectionQuestionSetToken,
      peerReviewCycleEnabled: false,
      selfReflectionCycleEnabled: false,
      managerReflectionCycleEnabled: false,
      upwardReviewCycleEnabled: false,
      notificationHour: DEFAULT_NOTIFICATION_HOUR,
      scheduleMode,
    });
    return await reviewCycles.findOneBy({
      token,
      organizationToken,
    });
  }

  async deleteCycle(
    cycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
  ) {
    await this.dataSource.transaction(async (em) => {
      const reviewCyclesRepository = em.getRepository(ReviewCycle);
      const reviewCycle = await reviewCyclesRepository.findOne({
        where: {
          token: Equal(cycleToken),
          organizationToken: Equal(organizationToken),
        },
      });
      if (!reviewCycle) {
        throw new NotFoundException();
      }
      if (reviewCycle.startedDate) {
        throw new BadRequestException();
      }
      const newScheduling = await this.newCycleSchedulingModel(
        reviewCycle.organizationToken,
      );
      if (newScheduling && reviewCycle.scheduleMode == ScheduleMode.SCHEDULED) {
        throw new ConflictException({
          displayMessage:
            'Before being deleted, this cycle must be unscheduled.',
        });
      }

      reviewCyclesRepository.softDelete({
        token: Equal(cycleToken),
        organizationToken: Equal(organizationToken),
      });
    });
  }

  async runCycleAgain(
    cycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
  ) {
    return this.dataSource.transaction(async (em) => {
      const reviewCyclesRepository = em.getRepository(ReviewCycle);
      const existingCycle = await reviewCyclesRepository.findOne({
        where: {
          token: Equal(cycleToken),
          organizationToken: Equal(organizationToken),
        },
        relations: {
          participants: true,
        },
      });
      if (!existingCycle) {
        throw new BadRequestException();
      }

      const newCycle = await this.createCycleInternal(
        existingCycle.name,
        existingCycle.organizationToken,
        em,
      );
      newCycle.notificationHour = existingCycle.notificationHour;
      newCycle.peerReviewShareMode = existingCycle.peerReviewShareMode;
      newCycle.selfReflectionProductName =
        existingCycle.selfReflectionProductName;
      newCycle.managerReviewProductName =
        existingCycle.managerReviewProductName;

      newCycle.participants = existingCycle.participants.filter((user) =>
        CUSTOMER_USER_ROLES.includes(user.role),
      );

      cloneReviewCycleModules(existingCycle, newCycle);

      await this.questionSetsService.cloneQuestionSet(
        existingCycle.upwardReviewQuestionSetToken,
        newCycle.upwardReviewQuestionSetToken,
        em,
      );
      await this.questionSetsService.cloneQuestionSet(
        existingCycle.peerReviewTemplateToken,
        newCycle.peerReviewTemplateToken,
        em,
      );
      // Clone self reflection questions and capture the token mapping
      const { oldToNewMap: selfReflectionTokenMap } =
        await this.questionSetsService.cloneQuestionSet(
          existingCycle.selfReflectionQuestionSetToken,
          newCycle.selfReflectionQuestionSetToken,
          em,
        );
      // Clone manager reflection questions, using the self reflection token map
      // to remap any counterpartQuestionTokens
      await this.questionSetsService.cloneQuestionSet(
        existingCycle.managerReflectionQuestionSetToken,
        newCycle.managerReflectionQuestionSetToken,
        em,
        selfReflectionTokenMap,
      );
      await reviewCyclesRepository.save(newCycle);

      // Create the schedule for the new cycle only when new cycle scheduling is disabled
      const enableNewCycleScheduling = await this.featuresService.booleanValue(
        Feature.ENABLE_NEW_CYCLE_SCHEDULING,
        organizationToken,
      );
      if (!enableNewCycleScheduling) {
        await this.createSchedule(
          newCycle,
          {
            cycleChanged: true,
            peerFeedbackChanged: newCycle.peerReviewCycleEnabled,
            upwardFeedbackChanged: newCycle.upwardReviewCycleEnabled,
            managerReviewChanged: newCycle.managerReflectionCycleEnabled,
            releaseChanged:
              newCycle.peerReviewCycleEnabled ||
              newCycle.managerReflectionCycleEnabled,
            selfReviewChanged: newCycle.selfReflectionCycleEnabled,
          },
          em,
        );
      }
      return newCycle;
    });
  }

  async update(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
    attributes: IReviewCycle,
  ) {
    return await this.dataSource.transaction(async (em) => {
      const repository = em.getRepository(ReviewCycle);

      const reviewCycle = await repository.findOneBy({
        token: reviewCycleToken,
        organizationToken,
      });
      if (!reviewCycle) {
        throw new NotFoundException();
      }

      const filteredAttributes = omit(attributes, [
        'token',
        'organizationToken',
        'events',
      ]);

      const originalNotificationHour = reviewCycle.notificationHour;
      const originalReviewCycle = { ...reviewCycle };
      assign(reviewCycle, filteredAttributes);

      await repository.save(reviewCycle);
      const updatedReviewCycle = await repository.findOne({
        where: {
          token: reviewCycleToken,
          organizationToken,
        },
        relations: {
          participants: true,
        },
      });

      const enableNewCycleScheduling = await this.featuresService.booleanValue(
        Feature.ENABLE_NEW_CYCLE_SCHEDULING,
        organizationToken,
      );

      if (enableNewCycleScheduling) {
        let removeEvents;
        let createEvents;
        if (
          originalReviewCycle.scheduleMode == ScheduleMode.UNSCHEDULED &&
          updatedReviewCycle.scheduleMode == ScheduleMode.UNSCHEDULED
        ) {
          // No scheduling needed.
          removeEvents = false;
          createEvents = false;
        }

        if (
          originalReviewCycle.scheduleMode == ScheduleMode.UNSCHEDULED &&
          updatedReviewCycle.scheduleMode == ScheduleMode.SCHEDULED
        ) {
          removeEvents = false;
          createEvents = true;
        }

        if (
          originalReviewCycle.scheduleMode == ScheduleMode.SCHEDULED &&
          updatedReviewCycle.scheduleMode == ScheduleMode.UNSCHEDULED
        ) {
          removeEvents = true;
          createEvents = false;
        }

        if (
          originalReviewCycle.scheduleMode == ScheduleMode.SCHEDULED &&
          updatedReviewCycle.scheduleMode == ScheduleMode.SCHEDULED
        ) {
          removeEvents = true;
          createEvents = true;
        }

        // Remove all events for this cycle.
        if (removeEvents) {
          await this.removeBatchEventByType(
            updatedReviewCycle,
            Object.values(ReviewCycleEventType) as ReviewCycleEventType[],
            em,
          );
        }

        // Add all events for this cycle.
        if (createEvents) {
          const overallStatus = await this.computeOverallStatus(
            updatedReviewCycle,
          );
          if (!overallStatus.ready) {
            throw new ConflictException({
              displayMessage: overallStatus.message,
            });
          }
          const scheduleStatus = await this.computeScheduleStatus(
            updatedReviewCycle,
          );
          if (!scheduleStatus.ready) {
            throw new ConflictException({
              displayMessage: scheduleStatus.message,
            });
          }

          const diff = {
            cycleChanged: true,
            peerFeedbackChanged: true,
            upwardFeedbackChanged: true,
            selfReviewChanged: true,
            managerReviewChanged: true,
            releaseChanged: true,
          };
          await this.createSchedule(updatedReviewCycle, diff, em);
        }

        // Refetch the review cycle and return it.
        return await repository.findOneBy({
          token: reviewCycleToken,
          organizationToken,
        });
      }

      if (reviewCycle.notificationHour !== originalNotificationHour) {
        await this.updateScheduleHour(
          updatedReviewCycle,
          reviewCycle.notificationHour,
          em,
        );
      }

      const diff = reviewCycleDiff(originalReviewCycle, updatedReviewCycle);

      const toRemove = [
        ...(diff.cycleChanged
          ? [
              ReviewCycleEventType.CYCLE_INTRO,
              ReviewCycleEventType.START_REVIEW_CYCLE,
            ]
          : []),
        ...(diff.managerReviewChanged
          ? [
              ReviewCycleEventType.START_MANAGER_REVIEWS,
              ReviewCycleEventType.MANAGER_REVIEW_REMINDER,
              ReviewCycleEventType.MANAGER_REVIEW_DUE_REMINDER,
              ReviewCycleEventType.MANAGER_REVIEW_OVERDUE_REMINDER,
            ]
          : []),
        ...(diff.peerFeedbackChanged
          ? [
              ReviewCycleEventType.START_PEER_REVIEW_CYCLE,
              ReviewCycleEventType.PEER_SELECTION_REMINDER,
              ReviewCycleEventType.PEER_APPROVAL_REMINDER,
              ReviewCycleEventType.SEND_PEER_FEEDBACK_REQUESTS,
              ReviewCycleEventType.FEEDBACK_REQUEST_REMINDER,
              ReviewCycleEventType.FEEDBACK_REQUEST_DUE_REMINDER,
              ReviewCycleEventType.FEEDBACK_REQUEST_OVERDUE_REMINDER,
            ]
          : []),
        ...(diff.upwardFeedbackChanged
          ? [
              ReviewCycleEventType.START_UPWARD_REVIEW_CYCLE,
              ReviewCycleEventType.SEND_UPWARD_FEEDBACK_REQUESTS,
              ReviewCycleEventType.UPWARD_FEEDBACK_REQUEST_REMINDER,
              ReviewCycleEventType.UPWARD_FEEDBACK_REQUEST_DUE_REMINDER,
              ReviewCycleEventType.UPWARD_FEEDBACK_REQUEST_OVERDUE_REMINDER,
            ]
          : []),
        ...(diff.selfReviewChanged
          ? [
              ReviewCycleEventType.START_SELF_REVIEWS,
              ReviewCycleEventType.SELF_REVIEW_REMINDER,
              ReviewCycleEventType.SELF_REVIEW_DUE_REMINDER,
              ReviewCycleEventType.SELF_REVIEW_OVERDUE_REMINDER,
            ]
          : []),
        ...(diff.releaseChanged ? [ReviewCycleEventType.RELEASE_REMINDER] : []),
      ];
      await this.removeBatchEventByType(updatedReviewCycle, toRemove, em);
      await this.createSchedule(updatedReviewCycle, diff, em);

      return updatedReviewCycle;
    });
  }

  private async updateScheduleHour(
    reviewCycle: ReviewCycle,
    hour: number,
    em: TransactionalEntityManager,
  ) {
    const repository = em.getRepository(ReviewCycleBatchEvent);

    const batches = await repository.find({
      where: {
        reviewCycleToken: reviewCycle.token,
        organizationToken: reviewCycle.organizationToken,
      },
      relations: {
        scheduledEvent: true,
      },
    });
    for (const batch of batches) {
      await this.scheduledEventsService.update(
        batch.scheduledEventToken,
        {
          manual: false,
          date: batch.scheduledEvent.date,
          hour,
          timezone: batch.scheduledEvent.timezone,
        },
        em,
      );
    }
  }

  private async removeBatchEventByType(
    reviewCycle: ReviewCycle,
    events: ReviewCycleEventType[],
    em?: TransactionalEntityManager,
  ) {
    if (events.length === 0) {
      return;
    }
    const repository = em
      ? em.getRepository(ReviewCycleBatchEvent)
      : this.reviewCycleBatchEvents;
    const batches = await repository.find({
      where: {
        organizationToken: reviewCycle.organizationToken,
        reviewCycleToken: reviewCycle.token,
      },
      relations: {
        scheduledEvent: true,
      },
    });

    for (const batch of batches) {
      if (batch.scheduledEvent?.processedDate) {
        // Don't delete batches that have already been processed.
        continue;
      }
      batch.events = batch.events.filter((event) => !events.includes(event));
      if (batch.events.length === 0) {
        await repository.remove(batch);
        await this.scheduledEventsService.delete(
          batch.scheduledEventToken,
          batch.organizationToken,
          em,
        );
      } else {
        await repository.save(batch);
      }
    }
  }

  private async createSchedule(
    reviewCycle: ReviewCycle,
    diff: IReviewCycleDiff,
    em: TransactionalEntityManager,
  ) {
    const {
      cycleChanged,
      peerFeedbackChanged,
      upwardFeedbackChanged,
      selfReviewChanged,
      managerReviewChanged,
      releaseChanged,
    } = diff;

    const organization = await this.organizationsService.getByToken(
      reviewCycle.organizationToken,
    );

    const startDate = cycleStartDate(reviewCycle);

    const allDates: IReviewCycleEventDate[] = [
      ...(cycleChanged
        ? cycleStartEventDates(startDate, reviewCycle.startedDate)
        : []),
      ...(peerFeedbackChanged ? peerEventDates(reviewCycle) : []),
      ...(upwardFeedbackChanged
        ? upwardEventDates(reviewCycle, startDate)
        : []),
      ...(selfReviewChanged ? selfReviewEventDates(reviewCycle) : []),
      ...(managerReviewChanged ? managerReviewEventDates(reviewCycle) : []),
      ...(releaseChanged ? releaseEventDates(reviewCycle) : []),
    ];

    const grouped = groupByDate(allDates);
    const now = new Date();
    for (const group of grouped) {
      const dateTime = date(
        format(group.date, 'yyyy-MM-dd'),
        reviewCycle.notificationHour,
        organization.defaultTimezone,
      );
      if (now > dateTime) {
        // Don't insert batch events in the past.
        continue;
      }
      await this.insertReviewCycleBatchEvent(
        reviewCycle.organizationToken,
        reviewCycle.token,
        group.types,
        {
          date: format(group.date, 'yyyy-MM-dd'),
          manual: false,
          hour: reviewCycle.notificationHour,
          timezone: organization.defaultTimezone,
        },
        em,
      );
    }
  }

  private computeScheduleStatus(reviewCycle: ReviewCycle) {
    const now = new Date();
    const hour = reviewCycle.notificationHour;
    if (reviewCycle.peerReviewCycleEnabled) {
      if (
        !reviewCycle.peerSelectionStartDate ||
        !reviewCycle.peerSelectionEndDate ||
        !reviewCycle.peerApprovalStartDate ||
        !reviewCycle.peerApprovalEndDate ||
        !reviewCycle.peerFeedbackStartDate ||
        !reviewCycle.peerFeedbackEndDate
      ) {
        return {
          ready: false,
          icon: '⚠️',
          message: 'Peer feedback schedule is incomplete',
        };
      }
      if (
        !reviewCycle.peerReviewCycleStarted &&
        notificationDate(reviewCycle.peerSelectionStartDate, hour) < now
      ) {
        return {
          ready: false,
          icon: '⚠️',
          message: `Peer selection can't be scheduled in the past`,
        };
      }
      if (
        !reviewCycle.peerReviewFeedbackRequested &&
        notificationDate(reviewCycle.peerFeedbackStartDate, hour) < now
      ) {
        return {
          ready: false,
          icon: '⚠️',
          message: `Peer feedback can't be scheduled in the past`,
        };
      }
    }

    if (reviewCycle.upwardReviewCycleEnabled) {
      if (
        !reviewCycle.upwardFeedbackStartDate ||
        !reviewCycle.upwardFeedbackEndDate
      ) {
        return {
          ready: false,
          icon: '⚠️',
          message: 'Upward feedback schedule is incomplete',
        };
      }
      if (
        !reviewCycle.upwardReviewFeedbackRequested &&
        notificationDate(reviewCycle.upwardFeedbackStartDate, hour) < now
      ) {
        return {
          ready: false,
          icon: '⚠️',
          message: `Upward feedback can't be scheduled in the past`,
        };
      }
    }

    if (reviewCycle.selfReflectionCycleEnabled) {
      if (!reviewCycle.selfReviewStartDate || !reviewCycle.selfReviewEndDate) {
        return {
          ready: false,
          icon: '⚠️',
          message: `Self ${pluralize(
            productDetails(reviewCycle.selfReflectionProductName).lowerCase,
            reviewCycle.participants.length,
          )} schedule is incomplete`,
        };
      }
      if (
        !reviewCycle.selfReflectionCycleStarted &&
        notificationDate(reviewCycle.selfReviewStartDate, hour) < now
      ) {
        return {
          ready: false,
          icon: '⚠️',
          message: `Self ${pluralize(
            productDetails(reviewCycle.selfReflectionProductName).lowerCase,
            reviewCycle.participants.length,
          )} can't be scheduled in the past`,
        };
      }
    }

    if (reviewCycle.managerReflectionCycleEnabled) {
      if (
        !reviewCycle.managerReviewStartDate ||
        !reviewCycle.managerReviewEndDate
      ) {
        return {
          ready: false,
          icon: '⚠️',
          message: `Manager ${pluralize(
            productDetails(reviewCycle.managerReviewProductName).lowerCase,
            reviewCycle.participants.length,
          )} schedule is incomplete`,
        };
      }
      if (
        !reviewCycle.managerReflectionCycleStarted &&
        notificationDate(reviewCycle.managerReviewStartDate, hour) < now
      ) {
        return {
          ready: false,
          icon: '⚠️',
          message: `Manager ${pluralize(
            productDetails(reviewCycle.managerReviewProductName).lowerCase,
            reviewCycle.participants.length,
          )} can't be scheduled in the past`,
        };
      }
    }
    return {
      ready: true,
      icon: '🔵',
      message: 'Ready to schedule',
    };
  }

  findOne(options: FindOneOptions<ReviewCycle>) {
    return this.reviewCycles.findOne(options);
  }

  isParticipant(reviewCycleToken: ReviewCycleToken, userToken: UserToken) {
    return this.reviewCycles.exist({
      where: {
        token: reviewCycleToken,
        participants: {
          token: userToken,
        },
      },
      relations: {
        participants: true,
      },
    });
  }

  async getParticipantSummary(
    reviewCycleToken: ReviewCycleToken,
    userToken: UserToken,
    organizationToken: OrganizationToken,
  ): Promise<IReviewCycleParticipantSummary> {
    const reviewCycle = await this.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken,
      },
    });
    if (!reviewCycle) {
      throw new BadRequestException();
    }
    const participant = await this.usersService.getOrganizationUser(
      userToken,
      organizationToken,
    );

    const isParticipant = await this.isParticipant(reviewCycleToken, userToken);
    const peerReview = await this.peerReviewsService.findOne({
      where: {
        reviewCycleToken,
        organizationToken,
        user: {
          token: userToken,
        },
      },
      relations: {
        user: true,
        approvedPeers: true,
        selectedPeers: true,
      },
    });
    const upwardReview = await this.upwardReviewsService.findOne({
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
    const selfReview = await this.reviewsService.getSelfReview(
      reviewCycleToken,
      userToken,
    );
    const managerReview = await this.reviewsService.getManagerReview(
      reviewCycleToken,
      userToken,
    );
    const dashboardRows = await this.reviewCycleDashboard(
      reviewCycleToken,
      userToken,
      organizationToken,
    );
    const openTasksResponse = await this.getTasks(
      reviewCycleToken,
      participant.token,
    );

    return {
      isParticipant,
      participant,
      peerReview,
      upwardReview,
      reviewCycle,
      selfReview,
      managerReview,
      dashboardRows,
      openTasksResponse,
    };
  }

  async getUserDashboard(
    currentUser: ISessionUserSnapshot,
    userToken: UserToken,
  ): Promise<IReviewCycleUserDashboardSummary> {
    const participantOnly = true;
    const reviewCycles = await this.listRelevantCycles(
      currentUser,
      userToken,
      participantOnly,
    );
    if (!reviewCycles || reviewCycles.length === 0) {
      return {};
    }

    const dashboardRows: IReviewCycleUserDashboardRow[] = [];
    for (const reviewCycle of reviewCycles) {
      const dashboardRow = await this.reviewCycleDashboardRow(
        reviewCycle.token,
        userToken,
        currentUser,
      );
      const userDashboardRow = { ...dashboardRow, reviewCycle };
      dashboardRows.push(userDashboardRow);
    }

    const isReport = await this.usersService.userReportsInto(
      userToken,
      currentUser.token,
    );

    return {
      dashboardRows,
      isReport,
    };
  }

  async getManagerWidgetDetails(
    userToken: UserToken,
    currentUser: ISessionUserSnapshot,
  ) {
    const reviewCycle = await this.findOne({
      where: {
        startedDate: Not(IsNull()),
        participants: { token: userToken },
      },
      order: {
        createdDate: 'DESC',
      },
      relations: {
        participants: true,
      },
    });
    if (!reviewCycle) {
      return {};
    }

    const dashboardRow = await this.reviewCycleDashboardRow(
      reviewCycle.token,
      userToken,
      currentUser,
    );
    const isReport = await this.usersService.userReportsInto(
      userToken,
      currentUser.token,
    );

    return {
      reviewCycle,
      dashboardRow,
      isReport,
    };
  }

  async addParticipants(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
    userToken: UserToken,
    includeTeam,
  ) {
    const reviewCycle = await this.reviewCycles.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken,
      },
      relations: {
        participants: true,
      },
    });
    if (!reviewCycle) {
      throw new NotFoundException();
    }

    const existingParticipantMap = createUserMap(reviewCycle.participants);
    const user = await this.usersService.getByToken(userToken);
    const newParticipants: IUser[] = [];
    if (!existingParticipantMap[user.token]) {
      newParticipants.push(user);
    }
    if (includeTeam) {
      const members = await this.usersService.getSubOrganizationMembers(
        userToken,
        organizationToken,
      );
      const memberUsers = await this.usersService.findAllByTokens(
        members.map((member) => member.token),
      );
      for (const newMember of memberUsers) {
        if (!existingParticipantMap[newMember.token]) {
          newParticipants.push(newMember);
        }
      }
    }
    if (newParticipants.length > 0) {
      reviewCycle.participants = [
        ...reviewCycle.participants,
        ...newParticipants,
      ];
      await this.reviewCycles.save(reviewCycle);
      if (reviewCycle.peerReviewCycleStarted) {
        await this.startPeerReviews(reviewCycle, newParticipants);
      }

      if (reviewCycle.upwardReviewCycleStarted) {
        // Create upward reviews for new participants if they are managers.
        const newUpwardReviewTokens = await this.startUpwardReviews(
          reviewCycle,
          newParticipants,
        );
        if (
          reviewCycle.upwardReviewFeedbackRequested &&
          newUpwardReviewTokens.length > 0
        ) {
          for (const newUpwardReviewToken of newUpwardReviewTokens) {
            await this.upwardReviewsService.requestUpwardFeedbackUnsafe(
              reviewCycle,
              newUpwardReviewToken,
            );
          }
        }

        // Add new participants to their managers upward reviews.
        const updatedUpwarFeedbackTokens =
          await this.upwardReviewsService.addReports(
            reviewCycle.token,
            newParticipants,
          );
        if (
          reviewCycle.upwardReviewFeedbackRequested &&
          updatedUpwarFeedbackTokens.length > 0
        ) {
          for (const updatedUpwarFeedbackToken of updatedUpwarFeedbackTokens) {
            await this.upwardReviewsService.requestUpwardFeedbackUnsafe(
              reviewCycle,
              updatedUpwarFeedbackToken,
              newParticipants,
            );
          }
        }
      }

      if (reviewCycle.selfReflectionCycleStarted) {
        await this.startSelfReviews(reviewCycle, newParticipants);
      }

      if (reviewCycle.managerReflectionCycleStarted) {
        await this.reviewsService.startManagerReviews(
          reviewCycle,
          newParticipants,
        );
      }
    }
  }

  async closeCycle(request: {
    reviewCycleToken: ReviewCycleToken;
    organizationToken: OrganizationToken;
    undo: boolean;
  }) {
    const { reviewCycleToken, organizationToken, undo } = request;
    const reviews = await this.reflectionsService.getByReviewCycle(
      organizationToken,
      reviewCycleToken,
    );
    const reflectionTokens = reviews.map((r) => r.token);
    await this.dataSource.transaction(async (em) => {
      const repository = em.getRepository(ReviewCycle);
      const reviewCycle = await repository.findOne({
        where: {
          token: reviewCycleToken,
          organizationToken,
        },
        relations: {
          participants: true,
        },
      });

      if (!reviewCycle) {
        throw new NotFoundException();
      }
      if (!reviewCycle.startedDate) {
        throw new BadRequestException();
      }

      reviewCycle.closedDate = undo ? null : new Date();
      await repository.save(reviewCycle);
      await this.reviewsService.closeReviews({
        reflectionTokens,
        organizationToken,
        em,
        undo,
      });
    });
  }

  async removeParticipant(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
    userToken: UserToken,
  ) {
    const reviewCycle = await this.reviewCycles.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken,
      },
      relations: {
        participants: true,
      },
    });
    if (!reviewCycle) {
      throw new NotFoundException();
    }

    const peerReviewDeleted = await this.peerReviewsService.delete(
      organizationToken,
      reviewCycleToken,
      userToken,
    );

    if (!peerReviewDeleted) {
      throw new BadRequestException();
    }
    const reflections = await this.reflectionsService.getByReviewCycle(
      reviewCycle.organizationToken,
      reviewCycle.token,
      { receiverToken: userToken },
    );
    const [selfReflections, managerReflections] = partition(
      reflections,
      (r) => r.authorToken === r.receiverToken,
    );
    if (selfReflections.length > 1 || managerReflections.length > 1) {
      throw new BadRequestException();
    }
    await this.reflectionsService.delete([
      ...selfReflections,
      ...managerReflections,
    ]);

    reviewCycle.participants = reviewCycle.participants.filter(
      (participant) => participant.token !== userToken,
    );
    await this.reviewCycles.save(reviewCycle);
  }

  async removeAllParticipants(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
  ) {
    const reviewCycle = await this.reviewCycles.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken,
      },
      relations: {
        participants: true,
      },
    });
    if (!reviewCycle) {
      throw new NotFoundException();
    }
    if (reviewCycle.startedDate) {
      throw new BadRequestException();
    }
    const newScheduling = await this.newCycleSchedulingModel(
      reviewCycle.organizationToken,
    );
    if (newScheduling && reviewCycle.scheduleMode == ScheduleMode.SCHEDULED) {
      throw new ConflictException({
        displayMessage:
          'Before removing all participants, this cycle must be unscheduled.',
      });
    }

    reviewCycle.participants = [];
    await this.reviewCycles.save(reviewCycle);
  }

  // Returns true if reminders were sent. False otherwise.
  async sendPeerFeedbackRequestReminders(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
    timing: 'in-progress' | 'due' | 'overdue',
  ): Promise<boolean> {
    const reviewCycle = await this.reviewCycles.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken,
      },
      relations: {
        participants: true,
      },
    });
    if (!reviewCycle) {
      throw new NotFoundException();
    }
    if (!reviewCycle.peerReviewFeedbackRequested) {
      return false;
    }

    await this.feedbackRequestService.sendReminders(
      organizationToken,
      reviewCycleToken,
      timing,
      FeedbackType.TEMPLATE,
    );
    return true;
  }

  // Returns true if reminders were sent. False otherwise.
  async sendUpwardFeedbackRequestReminders(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
    timing: 'in-progress' | 'due' | 'overdue',
  ): Promise<boolean> {
    const reviewCycle = await this.reviewCycles.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken,
      },
      relations: {
        participants: true,
      },
    });
    if (!reviewCycle) {
      throw new NotFoundException();
    }
    if (!reviewCycle.upwardReviewFeedbackRequested) {
      await this.reportEventIssue(
        `Can't send reminders before upward feedback requests are sent (${organizationToken},${reviewCycleToken},${timing})`,
      );

      return false;
    }

    await this.feedbackRequestService.sendReminders(
      organizationToken,
      reviewCycleToken,
      timing,
      FeedbackType.UPWARD,
    );
    return true;
  }

  // Returns true if the review cycle was started.
  // False otherwise (including if it was already started).
  async startReviewCycle(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
    trigger: Trigger,
  ) {
    const reviewCycle = await this.reviewCycles.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken,
      },
      relations: {
        participants: true,
      },
    });
    if (!reviewCycle) {
      await this.reportEventIssue(
        `${reviewCycleToken} will not start - not found`,
      );
      return false;
    }

    if (reviewCycle.startedDate) {
      await this.reportEventIssue(
        `${reviewCycleToken} will not start - already started`,
      );
      return false;
    }
    if (reviewCycle.participants.length === 0) {
      await this.reportEventIssue(
        `${reviewCycleToken} Cannot start review cycle with no participants`,
      );
      return false;
    }
    if (
      !reviewCycle.peerReviewCycleEnabled &&
      !reviewCycle.upwardReviewQuestionSetToken &&
      !reviewCycle.selfReflectionQuestionSetToken &&
      !reviewCycle.managerReflectionCycleEnabled
    ) {
      await this.reportEventIssue(
        `${reviewCycleToken} has no enabled modules and cannot be started`,
      );
      return false;
    }
    if (reviewCycle.peerReviewCycleEnabled) {
      const hasQuestions = await this.hasQuestions(
        reviewCycle.peerReviewTemplateToken,
      );
      if (!hasQuestions) {
        await this.reportEventIssue(
          `${reviewCycleToken} will not start - no peer questions`,
        );
        return false;
      }
    }
    if (reviewCycle.upwardReviewCycleEnabled) {
      const hasQuestions = await this.hasQuestions(
        reviewCycle.upwardReviewQuestionSetToken,
      );
      if (!hasQuestions) {
        await this.reportEventIssue(
          `${reviewCycleToken} will not start - no upward questions`,
        );
        return false;
      }
    }
    if (reviewCycle.selfReflectionCycleEnabled) {
      const hasQuestions = await this.hasQuestions(
        reviewCycle.selfReflectionQuestionSetToken,
      );
      if (!hasQuestions) {
        await this.reportEventIssue(
          `${reviewCycleToken} will not start - no self questions`,
        );
        return false;
      }
    }
    if (reviewCycle.managerReflectionCycleEnabled) {
      const hasQuestions = await this.hasQuestions(
        reviewCycle.managerReflectionQuestionSetToken,
      );
      if (!hasQuestions) {
        await this.reportEventIssue(
          `${reviewCycleToken} will not start - no manager questions`,
        );
        return false;
      }
    }

    reviewCycle.startedDate = new Date();
    await this.reviewCycles.save(reviewCycle);
    const newScheduling = await this.newCycleSchedulingModel(
      reviewCycle.organizationToken,
    );
    if (newScheduling && trigger == Trigger.MANUAL) {
      await this.removeBatchEventByType(reviewCycle, [
        ReviewCycleEventType.START_REVIEW_CYCLE,
      ]);
    }

    return true;
  }

  // Returns true if the introduction was sent, false otherwise.
  // This notification requires that the cycle has started to be sent.
  async sendCycleIntroduction(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
    trigger: Trigger,
  ): Promise<boolean> {
    const reviewCycle = await this.reviewCycles.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken,
      },
      relations: {
        participants: true,
      },
    });
    if (!reviewCycle) {
      throw new NotFoundException();
    }

    if (!reviewCycle.startedDate) {
      const cycleStarted = await this.startReviewCycle(
        reviewCycleToken,
        organizationToken,
        trigger,
      );
      if (!cycleStarted) {
        return false;
      }
    }

    if (!reviewCycle.introNotificationEnabled) {
      return true;
    }

    const suppressPeerSelection = await this.featuresService.booleanValue(
      Feature.SUPRESS_CYCLE_PEER_REQUEST_NOTIFICATIONS,
      organizationToken,
    );
    const adminOnly = await this.featuresService.booleanValue(
      Feature.ADMIN_ONLY_PEER_SELECTION,
      reviewCycle.organizationToken,
    );
    const content = renderReviewCycleStarted(
      reviewCycle,
      suppressPeerSelection || adminOnly,
    );
    for (const recipient of reviewCycle.participants) {
      await this.userNotificationsService.send({
        recipient,
        type: NotificationType.REVIEW_CYCLE_STARTED,
        ...content,
      });
    }
    const newScheduling = await this.newCycleSchedulingModel(
      reviewCycle.organizationToken,
    );
    if (newScheduling && trigger == Trigger.MANUAL) {
      await this.removeBatchEventByType(reviewCycle, [
        ReviewCycleEventType.CYCLE_INTRO,
      ]);
    }
    return true;
  }

  // Returns true if the peer review cycle was started.
  // False otherwise (including if it was already started).
  async startPeerReviewCycle(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
    trigger: Trigger,
  ) {
    const reviewCycle = await this.reviewCycles.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken,
      },
      relations: {
        participants: true,
      },
    });
    if (!reviewCycle) {
      throw new NotFoundException();
    }

    if (reviewCycle.peerReviewCycleStarted) {
      await this.reportEventIssue(
        `${reviewCycleToken} peer review cycle already started`,
      );
      return false;
    } else if (!reviewCycle.startedDate) {
      await this.reportEventIssue(
        `${reviewCycleToken} cycle has not started, not starting peer review cycle`,
      );
      return false;
    } else if (reviewCycle.participants.length === 0) {
      await this.reportEventIssue(
        `${reviewCycleToken} has no participants, not starting peer review cycle`,
      );
      return false;
    }

    await this.startPeerReviews(reviewCycle, reviewCycle.participants);

    const newScheduling = await this.newCycleSchedulingModel(organizationToken);
    if (newScheduling) {
      reviewCycle.peerSelectionStartDate = new Date();
      reviewCycle.peerApprovalStartDate = new Date();
    }
    reviewCycle.peerReviewCycleStarted = new Date();
    await this.reviewCycles.save(reviewCycle);
    if (newScheduling && trigger == Trigger.MANUAL) {
      await this.removeBatchEventByType(reviewCycle, [
        ReviewCycleEventType.START_PEER_REVIEW_CYCLE,
      ]);
    }

    return true;
  }

  private async hasQuestions(questionSetToken: QuestionSetToken) {
    const questionSet = await this.questionSetsService.getByToken(
      questionSetToken,
    );
    if (!questionSet || questionSet.questions.length === 0) {
      await this.reportEventIssue(
        `Review cycle question set ${questionSetToken} has no questions - bailing`,
      );
      return false;
    }

    return true;
  }

  // Returns true if the upward review cycle was started.
  // False otherwise (including if it was already started).
  async startUpwardReviewCycle(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
    trigger: Trigger,
  ) {
    const reviewCycle = await this.reviewCycles.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken,
      },
      relations: {
        participants: true,
      },
    });
    if (!reviewCycle) {
      throw new NotFoundException();
    }

    if (reviewCycle.upwardReviewCycleStarted) {
      await this.reportEventIssue(
        `${reviewCycleToken} will not start upward review cycle - already started`,
      );
      return false;
    } else if (!reviewCycle.startedDate) {
      await this.reportEventIssue(
        `${reviewCycleToken}  will not start upward cycle - cycle has not started`,
      );
      return false;
    }

    await this.startUpwardReviews(reviewCycle, reviewCycle.participants);

    reviewCycle.upwardReviewCycleStarted = new Date();
    await this.reviewCycles.save(reviewCycle);
    const newScheduling = await this.newCycleSchedulingModel(organizationToken);
    if (newScheduling && trigger == Trigger.MANUAL) {
      await this.removeBatchEventByType(reviewCycle, [
        ReviewCycleEventType.START_UPWARD_REVIEW_CYCLE,
      ]);
    }

    return true;
  }

  async sendPeerSelectionReminders(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
  ): Promise<boolean> {
    const reviewCycle = await this.reviewCycles.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken,
      },
      relations: {
        participants: true,
      },
    });
    if (!reviewCycle) {
      throw new NotFoundException();
    }
    if (!reviewCycle.peerReviewCycleStarted) {
      await this.reportEventIssue(
        `${reviewCycleToken} peer review cycle has not started, suppressing selection reminder`,
      );
      return false;
    }
    await this.peerReviewsService.sendPeerSelectionReminders(reviewCycle);
    return true;
  }

  async sendPeerApprovalReminders(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
  ) {
    const reviewCycle = await this.reviewCycles.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken,
      },
      relations: {
        participants: true,
      },
    });
    if (!reviewCycle) {
      throw new NotFoundException();
    }
    if (!reviewCycle.peerReviewCycleStarted) {
      await this.reportEventIssue(
        `${reviewCycleToken} peer review cycle has not started, suppressing approval reminder`,
      );
      return false;
    }
    await this.peerReviewsService.sendPeerApprovalReminders(reviewCycle);
    return true;
  }

  async sendPeerReviewFeedbackRequests(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
    trigger: Trigger,
  ) {
    const reviewCycle = await this.reviewCycles.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken,
      },
    });
    if (!reviewCycle) {
      throw new NotFoundException();
    }
    if (reviewCycle.peerReviewFeedbackRequested) {
      return false;
    }

    const hasQuestions = await this.hasQuestions(
      reviewCycle.peerReviewTemplateToken,
    );
    if (!hasQuestions) {
      await this.reportEventIssue(
        `${reviewCycleToken} will not send peer feedback requets - no questions exist`,
      );
      return false;
    }
    await this.peerReviewsService.requestReviewCyclePeerFeedback(reviewCycle);

    const newScheduling = await this.newCycleSchedulingModel(organizationToken);
    if (newScheduling) {
      reviewCycle.peerFeedbackStartDate = new Date();
    }
    reviewCycle.peerReviewFeedbackRequested = new Date();
    await this.reviewCycles.save(reviewCycle);
    if (newScheduling && trigger == Trigger.MANUAL) {
      await this.removeBatchEventByType(reviewCycle, [
        ReviewCycleEventType.SEND_PEER_FEEDBACK_REQUESTS,
      ]);
    }

    return true;
  }

  async sendUpwardReviewFeedbackRequests(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
    trigger: Trigger,
  ) {
    const reviewCycle = await this.reviewCycles.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken,
      },
    });
    if (!reviewCycle) {
      throw new NotFoundException();
    }
    if (!reviewCycle.startedDate || reviewCycle.upwardReviewFeedbackRequested) {
      await this.reportEventIssue(
        `${reviewCycleToken} not started - will not send upward feedback requests`,
      );
      return false;
    }
    if (reviewCycle.upwardReviewFeedbackRequested) {
      await this.reportEventIssue(
        `${reviewCycleToken} will not send upward feedback requests - already sent`,
      );
      return false;
    }

    const hasQuestions = await this.hasQuestions(
      reviewCycle.upwardReviewQuestionSetToken,
    );
    if (!hasQuestions) {
      await this.reportEventIssue(
        `${reviewCycleToken} will send upward feedback requests - no questions exist`,
      );
      return false;
    }

    if (!reviewCycle.upwardReviewCycleStarted) {
      const upwardReviewStarted = await this.startUpwardReviewCycle(
        reviewCycleToken,
        organizationToken,
        trigger,
      );
      if (!upwardReviewStarted) {
        return false;
      }
    }

    await this.upwardReviewsService.requestUpwardFeedback(reviewCycle);

    const newScheduling = await this.newCycleSchedulingModel(organizationToken);
    if (newScheduling) {
      reviewCycle.upwardFeedbackStartDate = new Date();
    }
    reviewCycle.upwardReviewFeedbackRequested = new Date();
    await this.reviewCycles.save(reviewCycle);
    if (newScheduling && trigger == Trigger.MANUAL) {
      await this.removeBatchEventByType(reviewCycle, [
        ReviewCycleEventType.SEND_UPWARD_FEEDBACK_REQUESTS,
      ]);
    }

    return true;
  }

  async createUpwardFeedbackReviewAndSendRequests(
    organizationToken: OrganizationToken,
    reviewCycleToken: ReviewCycleToken,
    userToken: UserToken,
  ) {
    const reviewCycle = await this.reviewCycles.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken,
      },
      relations: {
        participants: true,
      },
    });
    if (!reviewCycle) {
      throw new NotFoundException();
    }

    const upwardReviewToken = await this.upwardReviewsService.createNewReview(
      userToken,
      reviewCycle,
    );

    if (reviewCycle.upwardReviewFeedbackRequested) {
      await this.upwardReviewsService.requestUpwardFeedbackUnsafe(
        reviewCycle,
        upwardReviewToken,
      );
    }
  }

  async sendUserPeerReviewFeedbackRequests(
    reviewCycleToken: ReviewCycleToken,
    userToken: UserToken,
    organizationToken: OrganizationToken,
  ) {
    const reviewCycle = await this.reviewCycles.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken,
      },
    });
    if (!reviewCycle) {
      throw new NotFoundException();
    }

    const peerReview = await this.peerReviewsService.findOne({
      where: {
        reviewCycleToken,
        user: {
          token: userToken,
        },
        organizationToken,
      },
      relations: {
        user: true,
        approvedPeers: true,
      },
    });
    if (!peerReview) {
      throw new NotFoundException();
    }

    await this.peerReviewsService.requestPeerReviewFeedback(
      reviewCycle,
      peerReview,
    );
  }

  async getPeerReviews(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
  ) {
    const reviewCycle = await this.reviewCycles.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken,
      },
      relations: {
        participants: true,
      },
    });
    if (!reviewCycle) {
      throw new NotFoundException();
    }

    const [peerReviews] = await this.peerReviewsService.findAndCount({
      where: {
        reviewCycle: { token: reviewCycle.token },
      },
      relations: {
        user: true,
        reviewCycle: true,
        selectedPeers: true,
        approvedPeers: true,
      },
      order: {
        user: {
          name: 'ASC',
        },
      },
    });
    return peerReviews;
  }

  // returns true if notifications sent, false otherwise.
  async sendSelfReflectionReminder(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
    timing: 'in-progress' | 'due' | 'overdue',
  ) {
    const reviewCycle = await this.reviewCycles.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken,
      },
      relations: {
        participants: true,
      },
    });
    if (!reviewCycle) {
      throw new NotFoundException();
    }
    if (!reviewCycle.selfReflectionCycleStarted) {
      await this.reportEventIssue(
        `${reviewCycleToken} self reflections not already sent, suppressing reminder`,
      );
      return false;
    }
    const reflections = await this.reflectionsService.getByReviewCycle(
      organizationToken,
      reviewCycleToken,
    );
    const incompleteSelfReflections = reflections.filter(
      (r) =>
        r.authorToken === r.receiverToken && r.state === ReflectionState.DRAFT,
    );

    const webOnlyReviews = await this.featuresService.booleanValue(
      Feature.WEB_ONLY_REVIEWS,
      reviewCycle.organizationToken,
    );
    for (const reflection of incompleteSelfReflections) {
      const content =
        timing === 'overdue'
          ? renderSelfReflectionOverdue(
              reflection.token,
              reflection.productName,
              webOnlyReviews,
            )
          : renderSelfReflectionReminder(
              reflection.token,
              reviewCycle.selfReviewEndDate,
              timing === 'due',
              reflection.productName,
              webOnlyReviews,
            );
      await this.userNotificationsService.send({
        recipient: reflection.author,
        type: NotificationType.SELF_REFLECTION_REMINDER,
        ...content,
      });
    }

    return true;
  }

  // Returns true if the self reflection component
  // was started. False otherwise (including if it was already started).
  async startSelfReflectionCycle(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
    trigger: Trigger,
  ): Promise<boolean> {
    const reviewCycle = await this.reviewCycles.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken,
      },
      relations: {
        participants: true,
      },
    });
    if (!reviewCycle) {
      await this.reportEventIssue(`${reviewCycleToken} not found`);
      throw new NotFoundException();
    }
    if (reviewCycle.selfReflectionCycleStarted) {
      await this.reportEventIssue(
        `${reviewCycleToken} self reflections already sent, not re-sending`,
      );
      return false;
    } else if (!reviewCycle.startedDate) {
      await this.reportEventIssue(
        `${reviewCycleToken} review cycle not started, not starting self reflections`,
      );
      return false;
    }

    const hasQuestions = await this.hasQuestions(
      reviewCycle.selfReflectionQuestionSetToken,
    );
    if (!hasQuestions) {
      await this.reportEventIssue(
        `${reviewCycleToken} will not start self review cycle - no questions exist`,
      );
      return false;
    }

    const newScheduling = await this.newCycleSchedulingModel(
      reviewCycle.organizationToken,
    );
    if (newScheduling) {
      reviewCycle.selfReviewStartDate = new Date();
    }
    await this.reviewCycles.save(reviewCycle);
    const participants = reviewCycle.participants;
    await this.startSelfReviews(reviewCycle, participants);
    if (newScheduling && trigger == Trigger.MANUAL) {
      await this.removeBatchEventByType(reviewCycle, [
        ReviewCycleEventType.START_SELF_REVIEWS,
      ]);
    }

    return true;
  }

  private async reportEventIssue(message: string) {
    this.logger.warn(message);
    await this.slackNotificationsService.sendInternalNotification(message);
  }

  private async startPeerReviews(
    reviewCycle: IReviewCycle,
    participants: IUser[],
  ) {
    for (const newParticipant of participants) {
      await this.peerReviewsService.createNewReview(
        newParticipant.token,
        reviewCycle,
      );
    }
  }

  private async startUpwardReviews(
    reviewCycle: IReviewCycle,
    participants: IUser[],
  ) {
    const newUpwardReviewTokens = [];
    for (const newParticipant of participants) {
      const upwardReviewToken = await this.upwardReviewsService.createNewReview(
        newParticipant.token,
        reviewCycle,
      );
      if (upwardReviewToken) {
        newUpwardReviewTokens.push(upwardReviewToken);
      }
    }
    return newUpwardReviewTokens;
  }

  private async startSelfReviews(
    reviewCycle: IReviewCycle,
    participants: IUser[],
  ) {
    const participantsByToken = mapByToken<IUser, UserToken>(participants);

    const now = new Date();
    const productName = reviewCycle.selfReflectionProductName;
    const specs: ReflectionSpec[] = participants.map((user) => ({
      title: reviewCycle.name,
      organizationToken: reviewCycle.organizationToken,
      accomplishments: [],
      authorToken: user.token,
      receiverToken: user.token,
      startDate: now,
      endDate: now,
      reviewCycleToken: reviewCycle.token,
      includeWork: false,
      includePrivateNote: false,
      questionSetToken: reviewCycle.selfReflectionQuestionSetToken,
      dueDate: reviewCycle.selfReviewEndDate,
      productName,
    }));

    const reflections = await this.dataSource.transaction(
      async (transactionalEntityManager) => {
        if (!reviewCycle.selfReflectionCycleStarted) {
          reviewCycle.selfReflectionCycleStarted = new Date();
          await transactionalEntityManager
            .getRepository(ReviewCycle)
            .save(reviewCycle);
        }
        return await this.reflectionsService.createReflections(
          specs,
          transactionalEntityManager,
          reviewCycle.selfReviewEndDate,
        );
      },
    );
    const webOnlyReviews = await this.featuresService.booleanValue(
      Feature.WEB_ONLY_REVIEWS,
      reviewCycle.organizationToken,
    );
    for (const reflection of reflections) {
      await this.userNotificationsService.send({
        recipient: participantsByToken.get(reflection.authorToken),
        ...renderSelfReflectionCreated(
          reflection.token,
          reviewCycle.selfReviewEndDate,
          productName,
          webOnlyReviews,
        ),
        type: NotificationType.SELF_REFLECTION_CREATED,
      });
    }
  }

  // returns true if notifications sent, false otherwise.
  async sendManagerReflectionReminder(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
    timing: 'in-progress' | 'due' | 'overdue',
  ): Promise<boolean> {
    const skipManagerCycleNotifications =
      await this.featuresService.booleanValue(
        Feature.SKIP_MANAGER_CYCLE_NOTIFICATIONS,
        organizationToken,
      );
    if (skipManagerCycleNotifications) {
      return false;
    }

    const reviewCycle = await this.reviewCycles.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken,
      },
      relations: {
        participants: true,
      },
    });
    if (!reviewCycle) {
      throw new NotFoundException();
    }
    if (!reviewCycle.managerReflectionCycleStarted) {
      await this.reportEventIssue(
        `${reviewCycleToken} manager reflections not already sent, suppressing reminder`,
      );
      return false;
    }
    const reflections = await this.reflectionsService.getByReviewCycle(
      organizationToken,
      reviewCycleToken,
    );
    const incompleteManagerReflections = reflections.filter(
      (r) =>
        r.authorToken !== r.receiverToken && r.state === ReflectionState.DRAFT,
    );

    const webOnlyManagerReviews = await this.featuresService.booleanValue(
      Feature.WEB_ONLY_MANAGER_REVIEWS,
      reviewCycle.organizationToken,
    );
    const webOnlyReviews = await this.featuresService.booleanValue(
      Feature.WEB_ONLY_REVIEWS,
      reviewCycle.organizationToken,
    );
    for (const reflection of incompleteManagerReflections) {
      const { email, slack } =
        timing === 'overdue'
          ? renderManagerReflectionOverdue(
              reflection,
              reflection.receiver.name,
              webOnlyManagerReviews || webOnlyReviews,
            )
          : renderManagerReflectionReminder(
              reflection,
              reflection.receiver.name,
              reviewCycle.managerReviewEndDate,
              timing === 'due',
              webOnlyManagerReviews || webOnlyReviews,
            );
      await this.userNotificationsService.send({
        recipient: reflection.author,
        email,
        slack,
        type: NotificationType.MANAGER_REFLECTION_REMINDER,
      });
    }

    return true;
  }

  // Returns true if the self reflection component
  // was started. False otherwise (including if it was already started).
  async startManagerReflectionCycle(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
    trigger: Trigger,
  ): Promise<boolean> {
    const reviewCycle = await this.reviewCycles.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken,
      },
      relations: {
        participants: true,
      },
    });
    if (!reviewCycle) {
      throw new NotFoundException();
    }
    if (reviewCycle.managerReflectionCycleStarted) {
      await this.reportEventIssue(
        `${reviewCycleToken} manager reflections already sent, not re-sending`,
      );
      return false;
    } else if (!reviewCycle.startedDate) {
      await this.reportEventIssue(
        `${reviewCycleToken} review cycle not started, not starting manager reflections`,
      );
      return false;
    }
    const hasQuestions = await this.hasQuestions(
      reviewCycle.managerReflectionQuestionSetToken,
    );
    if (!hasQuestions) {
      await this.reportEventIssue(
        `${reviewCycleToken} will not start manager cycle - no questions exist`,
      );
      return false;
    }

    const newScheduling = await this.newCycleSchedulingModel(
      reviewCycle.organizationToken,
    );
    if (newScheduling) {
      reviewCycle.managerReviewStartDate = new Date();
    }
    await this.reviewCycles.save(reviewCycle);
    await this.reviewsService.startManagerReviews(
      reviewCycle,
      reviewCycle.participants,
    );
    if (newScheduling && trigger == Trigger.MANUAL) {
      await this.removeBatchEventByType(reviewCycle, [
        ReviewCycleEventType.START_MANAGER_REVIEWS,
      ]);
    }

    return true;
  }

  async reviewCycleAdminStatus(
    reviewCycleToken: ReviewCycleToken,
    currentUser: ISessionUserSnapshot,
  ): Promise<IReviewCycleStatus> {
    const reviewCycle = await this.reviewCycles.findOne({
      where: [
        {
          token: reviewCycleToken,
          organizationToken: currentUser.organizationToken,
        },
      ],
      relations: {
        participants: true,
      },
    });
    if (!reviewCycle) {
      throw new NotFoundException();
    }

    const participants = sortBy(reviewCycle.participants, 'name');
    const dashboardRows = await this.createDashboardRowsForParticipants(
      reviewCycle,
      participants,
    );
    const status = createReviewCycleStatus(reviewCycle, dashboardRows);
    status.overall = await this.computeOverallStatus(reviewCycle);
    return status;
  }

  private async computeOverallStatus(reviewCycle: IReviewCycle) {
    if (reviewCycle.participants.length === 0) {
      return {
        icon: '⚠️',
        message: 'At least one participant is required',
        ready: false,
      };
    }
    if (reviewCycle.peerReviewCycleEnabled) {
      const questionSet = await this.questionSetsService.getByToken(
        reviewCycle.peerReviewTemplateToken,
      );
      if (!questionSet || questionSet.questions.length === 0) {
        return {
          icon: '⚠️',
          message: 'At least one question is required for peer reviews',
          ready: false,
        };
      }
    }
    if (reviewCycle.upwardReviewCycleEnabled) {
      const questionSet = await this.questionSetsService.getByToken(
        reviewCycle.upwardReviewQuestionSetToken,
      );
      if (!questionSet || questionSet.questions.length === 0) {
        return {
          icon: '⚠️',
          message: 'At least one question is required for upward feedback',
          ready: false,
        };
      }
    }
    if (reviewCycle.selfReflectionCycleEnabled) {
      const questionSet = await this.questionSetsService.getByToken(
        reviewCycle.selfReflectionQuestionSetToken,
      );
      if (!questionSet || questionSet.questions.length === 0) {
        return {
          icon: '⚠️',
          message: `At least one question is required for self ${
            productDetails(reviewCycle.selfReflectionProductName).lowerCase
          }`,
          ready: false,
        };
      }
    }
    if (reviewCycle.managerReflectionCycleEnabled) {
      const questionSet = await this.questionSetsService.getByToken(
        reviewCycle.managerReflectionQuestionSetToken,
      );
      if (!questionSet || questionSet.questions.length === 0) {
        return {
          icon: '⚠️',
          message: `At least one question is required for manager ${
            productDetails(reviewCycle.managerReviewProductName).lowerCase
          }`,
          ready: false,
        };
      }
    }

    if (reviewCycle.closedDate) {
      return {
        icon: '☑️',
        message: 'Closed',
        ready: false,
      };
    }

    if (!reviewCycle.startedDate) {
      if (reviewCycle.scheduleMode === ScheduleMode.UNSCHEDULED) {
        return {
          icon: '🔵',
          message: 'Ready to schedule',
          ready: true,
        };
      } else {
        return {
          icon: '🟢',
          message: 'Scheduled to start',
          ready: true,
        };
      }
    }

    if (reviewCycle.startedDate) {
      if (reviewCycle.scheduleMode === ScheduleMode.UNSCHEDULED) {
        return {
          icon: '🔵',
          message: 'In progress but not currently scheduled',
          ready: true,
        };
      } else {
        const endDate = cycleEndDate(reviewCycle);
        const now = new Date();
        if (endDate < now) {
          return {
            icon: '✅',
            message: 'Ended',
            ready: true,
          };
        } else {
          return {
            icon: '🟢',
            message: 'In progress',
            ready: true,
          };
        }
      }
    }
  }

  async generateExport(reviewCycle: ReviewCycle): Promise<string> {
    const peerFeedbackResponses =
      await this.feedbackService.exportCycleResponses(
        'Peer Feedback',
        FeedbackType.TEMPLATE,
        reviewCycle.peerReviewTemplateToken,
        reviewCycle.token,
      );
    const upwardFeedbackResponses =
      await this.feedbackService.exportCycleResponses(
        'Upward Feedback',
        FeedbackType.UPWARD,
        reviewCycle.upwardReviewQuestionSetToken,
        reviewCycle.token,
      );
    const reflectionResponses =
      await this.reflectionsService.exportCycleResponses(reviewCycle);

    return generateExportResponsesCsv([
      ...peerFeedbackResponses,
      ...upwardFeedbackResponses,
      ...reflectionResponses,
    ]);
  }

  async reviewCycleDashboard(
    reviewCycleToken: ReviewCycleToken,
    userToken: UserToken,
    organizationToken: OrganizationToken,
  ): Promise<IReviewCycleDashboardRow[]> {
    const teamMembers = await this.usersService.getSubOrganizationMembers(
      userToken,
      organizationToken,
    );
    const teamMemberTokens = teamMembers.map((member) => member.token);
    const reviewCycle = await this.reviewCycles.findOne({
      where: [
        {
          token: reviewCycleToken,
          organizationToken,
          participants: {
            token: In(teamMemberTokens),
          },
        },
      ],
      relations: {
        participants: true,
      },
    });
    if (!reviewCycle) {
      return [];
    }

    const participants = sortBy(reviewCycle.participants, 'name');
    return await this.createDashboardRowsForParticipants(
      reviewCycle,
      participants,
    );
  }

  async reviewCycleDashboardRow(
    reviewCycleToken: ReviewCycleToken,
    userToken: UserToken,
    currentUser: ISessionUserSnapshot,
  ): Promise<IReviewCycleDashboardRow | undefined> {
    const reviewCycle = await this.reviewCycles.findOne({
      where: [
        {
          token: reviewCycleToken,
          organizationToken: currentUser.organizationToken,
          participants: {
            token: userToken,
          },
        },
      ],
      relations: {
        participants: true,
      },
    });
    if (!reviewCycle) {
      return;
    }

    const rows = await this.createDashboardRowsForParticipants(
      reviewCycle,
      reviewCycle.participants,
    );
    return rows[0];
  }

  async searchAdminDashboard(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
    skip: number,
    limit: number,
    filter?: DashboardRowFilter,
  ): Promise<ISearchResults<IReviewCycleDashboardRow>> {
    const reviewCycle = await this.reviewCycles.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken,
      },
      relations: {
        participants: {
          teams: true,
        },
      },
    });
    if (!reviewCycle) {
      throw new NotFoundException();
    }

    const participants = sortBy(reviewCycle.participants, 'name');
    const rows = await this.createDashboardRowsForParticipants(
      reviewCycle,
      participants,
    );
    let filteredRows = rows;
    if (filter === DashboardRowFilter.MISSING_SELECTED_PEERS) {
      filteredRows = rows.filter(
        (row) => !row.peersSelected && !row.peersApproved,
      );
    } else if (filter === DashboardRowFilter.MISSING_APPROVED_PEERS) {
      filteredRows = rows.filter((row) => !row.peersApproved);
    } else if (filter === DashboardRowFilter.MISSING_FEEDBACK) {
      filteredRows = rows.filter(
        (row) =>
          row.peersApproved && row.peerFeedbackReceived < row.peersApproved,
      );
    } else if (filter === DashboardRowFilter.MISSING_MANAGER_REVIEW) {
      filteredRows = rows.filter((row) => !row.managerReflectionCompleted);
    } else if (filter === DashboardRowFilter.MISSING_SELF_REVIEW) {
      filteredRows = rows.filter((row) => !row.selfReflectionCompleted);
    }

    filteredRows = filteredRows.slice(skip, skip + limit);
    return {
      results: filteredRows,
      total: reviewCycle.participants.length,
    };
  }

  async adminTeamDashboard(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
  ): Promise<Record<UserToken, IReviewCycleTeamSummary>> {
    const reviewCycle = await this.reviewCycles.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken,
      },
      relations: {
        participants: {
          teams: {
            manager: true,
          },
        },
      },
    });
    if (!reviewCycle) {
      throw new NotFoundException();
    }

    const participants = sortBy(reviewCycle.participants, 'name');
    const participantRows = await this.createDashboardRowsForParticipants(
      reviewCycle,
      participants,
    );
    const rowByUserToken: Record<UserToken, IReviewCycleDashboardRow> = {};
    for (const row of participantRows) {
      rowByUserToken[row.participantToken] = row;
    }

    const teamSummaries: Record<UserToken, IReviewCycleTeamSummary> = {};
    for (const participant of participants) {
      const row = rowByUserToken[participant.token];
      if (!row) {
        continue;
      }
      for (const team of participant.teams) {
        if (!teamSummaries[team.token]) {
          teamSummaries[team.token] = emptyTeamSummary(team);
        }

        teamSummaries[team.token].totalParticipants++;
        if (row.peersSelected > 0) {
          teamSummaries[team.token].peersSelected++;
        }
        if (row.peersApproved > 0) {
          teamSummaries[team.token].peersApproved++;
        }
        if (row.selfReflectionCompleted) {
          teamSummaries[team.token].selfReflectionCompleted++;
        }
        if (row.managerReflectionCompleted) {
          teamSummaries[team.token].managerReflectionCompleted++;
        }
        if (row.peerFeedbackReceived > 0) {
          teamSummaries[team.token].feedbackReceived++;
        }
      }
    }

    return teamSummaries;
  }

  // Returns true if notification sent, false otherwise.
  async sendReleaseReviewsReminder(
    reviewCycleToken: ReviewCycleToken,
    organizationToken: OrganizationToken,
  ) {
    const skipManagerCycleNotifications =
      await this.featuresService.booleanValue(
        Feature.SKIP_MANAGER_CYCLE_NOTIFICATIONS,
        organizationToken,
      );
    if (skipManagerCycleNotifications) {
      return;
    }

    const disableCycleRelease = await this.featuresService.booleanValue(
      Feature.DISABLE_CYCLE_RELEASE,
      organizationToken,
    );
    if (disableCycleRelease) {
      return;
    }

    const reviewCycle = await this.reviewCycles.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken,
      },
      relations: {
        participants: true,
      },
    });
    if (!reviewCycle) {
      throw new NotFoundException();
    }
    if (!isReleasable(reviewCycle)) {
      return false;
    }

    const [unsharedPeerReviews] = await this.peerReviewsService.findAndCount({
      where: {
        reviewCycleToken: reviewCycle.token,
        organizationToken,
        feedbackReleasedDate: IsNull(),
        user: {
          managerTokens: ArrayNotEmpty(),
        },
      },
      relations: {
        user: true,
      },
    });

    const notSharedByManager = new Map<UserToken, IUser[]>();
    for (const peerReview of unsharedPeerReviews) {
      const manager = await this.usersService.getPrimaryManagerOf(
        peerReview.user,
      );
      if (!manager) {
        continue;
      }

      if (!notSharedByManager.has(manager.token)) {
        notSharedByManager.set(manager.token, [peerReview.user]);
      } else {
        notSharedByManager.get(manager.token).push(peerReview.user);
      }
    }

    const reflections = await this.reflectionsService.getByReviewCycle(
      organizationToken,
      reviewCycleToken,
    );

    const notSharedManagerReflections = reflections
      .filter(isManagerReflection)
      .filter((r) => !r.sharedDate && r.state === ReflectionState.COMPLETE);

    for (const reflection of notSharedManagerReflections) {
      if (!notSharedByManager.has(reflection.authorToken)) {
        notSharedByManager.set(reflection.authorToken, [reflection.receiver]);
      } else {
        // users with already unreleased feedback.
        const users = notSharedByManager.get(reflection.authorToken);
        if (!users.some((u) => u.token === reflection.receiverToken)) {
          users.push(reflection.receiver);
        }
      }
    }

    const managers = await this.usersService.getOrganizationUsers(
      [...notSharedByManager.keys()],
      organizationToken,
    );
    const managersByToken = new Map(managers.map((u) => [u.token, u]));

    for (const [managerToken, users] of notSharedByManager) {
      for (const user of users) {
        const manager = managersByToken.get(managerToken);
        await this.userNotificationsService.send({
          recipient: manager,
          ...renderShareReminder(user, reviewCycle),
          type: NotificationType.MANAGER_REFLECTION_RELEASE_REMINDER,
        });
      }
    }

    return true;
  }

  // Returns true if any new content was released.
  async releaseCycleContent(
    reviewCycleToken: ReviewCycleToken,
    currentUser: ISessionUserSnapshot,
    participantToken: UserToken,
  ): Promise<
    | { managerReviewReleased: boolean; feedbackReleased: boolean }
    | 'not-found'
    | 'no-permission'
  > {
    const reviewCycle = await this.reviewCycles.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken: currentUser.organizationToken,
      },
    });
    const participantUser = await this.usersService.getByToken(
      participantToken,
    );
    if (!participantUser || !reviewCycle) {
      return 'not-found';
    }

    const canRelease =
      CUSTOMER_ADMIN_ROLES.some((role) => role === currentUser.role) ||
      isManagerOf(participantUser, currentUser.token);
    if (!canRelease) {
      return 'no-permission';
    }

    const disableCycleRelease = await this.featuresService.booleanValue(
      Feature.DISABLE_CYCLE_RELEASE,
      currentUser.organizationToken,
    );
    if (disableCycleRelease) {
      return 'no-permission';
    }

    const feedbackReleased = reviewCycle.peerReviewCycleEnabled
      ? await this.peerReviewsService.releasePeerFeedback(
          reviewCycleToken,
          participantToken,
        )
      : false;

    if (
      reviewCycle.upwardReviewCycleEnabled &&
      reviewCycle.upwardReviewShareMode === ShareMode.SHARED
    ) {
      await this.upwardReviewsService.releaseUpwardFeedback(
        reviewCycleToken,
        participantToken,
      );
    }

    const managerReviewReleased = reviewCycle.managerReflectionCycleEnabled
      ? await this.reviewsService.releaseReview(
          reviewCycleToken,
          participantToken,
        )
      : false;

    if (feedbackReleased || managerReviewReleased) {
      await this.userNotificationsService.send({
        recipient: participantUser,
        ...renderReviewsShared(reviewCycle, {
          managerReviewReleased,
          feedbackReleased,
        }),
        type: NotificationType.REVIEW_CYCLE_SHARED,
      });
    }
    return { feedbackReleased, managerReviewReleased };
  }

  async isFeedbackReleased(
    reviewCycleToken: ReviewCycleToken,
    userToken: UserToken,
  ): Promise<boolean> {
    const peerReview = await this.peerReviewsService.findOne({
      where: { reviewCycleToken, user: { token: userToken } },
    });
    return !!peerReview?.feedbackReleasedDate;
  }

  private async createDashboardRowsForParticipants(
    reviewCycle: IReviewCycle,
    participants: IUser[],
  ) {
    const participantTokens = participants.map((p) => p.token);
    const peerReviewRowInfos = await this.getPeerReviewsInfo(
      reviewCycle.token,
      participantTokens,
    );
    const upwardReviewRowInfos = await this.getUpwardFeedbackInfo(
      reviewCycle.token,
      participantTokens,
    );
    const reflections = await this.reflectionsService.getByReviewCycle(
      reviewCycle.organizationToken,
      reviewCycle.token,
    );
    const [selfReflections, managerReflections] = partition(
      reflections,
      (r) => r.authorToken === r.receiverToken,
    );

    const dashboadRows: IReviewCycleDashboardRow[] = [];
    for (const participant of participants) {
      const selfReflection = selfReflections.find(
        (reflection) => reflection.receiverToken === participant.token,
      );
      const managerReflection = managerReflections.find(
        (reflection) => reflection.receiverToken === participant.token,
      );
      // We always have to share the manager review component.
      const totalToShare =
        (reviewCycle.managerReflectionCycleEnabled ? 1 : 0) +
        (reviewCycle.peerReviewCycleEnabled &&
        reviewCycle.peerReviewShareMode === ShareMode.SHARED
          ? 1
          : 0) +
        (reviewCycle.upwardReviewCycleEnabled &&
        reviewCycle.upwardReviewShareMode === ShareMode.SHARED
          ? 1
          : 0);
      const sharedCount =
        peerReviewRowInfos[participant.token].peerSharedCount +
        upwardReviewRowInfos[participant.token].upwardSharedCount +
        (managerReflection?.sharedDate ? 1 : 0);
      const releasedContent =
        sharedCount === totalToShare
          ? 'all'
          : sharedCount === 0
          ? 'none'
          : 'partial';
      dashboadRows.push({
        managerReviewReleased: !!managerReflection?.sharedDate,
        releasedContent,
        participantToken: participant.token,
        participant,
        ...peerReviewRowInfos[participant.token],
        ...upwardReviewRowInfos[participant.token],
        selfReflectionSent: !!selfReflection,
        selfReflectionCompleted: !!selfReflection?.sharedDate,
        selfReflectionToken: selfReflection?.token,
        managerReflectionSent: !!managerReflection,
        managerReflectionCompleted:
          managerReflection?.state === ReflectionState.COMPLETE ||
          managerReflection?.state === ReflectionState.SHARED,
        managerReflectionToken: managerReflection?.token,
        managerReflectionAuthorToken: managerReflection?.authorToken,
      });
    }
    return dashboadRows;
  }

  private async getUpwardFeedbackInfo(
    reviewCycleToken: ReviewCycleToken,
    participantTokens: UserToken[],
  ): Promise<Record<UserToken, IUpwardFeedbacRowInfo>> {
    const upwardReviewRowInfos: Record<UserToken, IUpwardFeedbacRowInfo> = {};
    const [upwardReviews] = await this.upwardReviewsService.findAndCount({
      where: {
        reviewCycleToken,
        user: { token: In(participantTokens) },
      },
      relations: {
        user: true,
        approvedReports: true,
      },
    });
    const [requests] = await this.feedbackRequestService.findAndCount({
      where: [
        {
          reviewCycleToken,
          receiverToken: In(participantTokens),
          type: FeedbackType.UPWARD,
        },
        {
          reviewCycleToken,
          giverToken: In(participantTokens),
          type: FeedbackType.UPWARD,
        },
      ],
      relations: {
        feedback: true,
        receiver: true,
        giver: true,
      },
    });
    for (const participantToken of participantTokens) {
      const upwardReview = upwardReviews.find(
        (upwardReview) => upwardReview.user.token === participantToken,
      );
      upwardReviewRowInfos[participantToken] = computeUpwardReviewInfo(
        participantToken,
        requests,
        upwardReview,
      );
    }

    return upwardReviewRowInfos;
  }

  private async getPeerReviewsInfo(
    reviewCycleToken: ReviewCycleToken,
    participantTokens: UserToken[],
  ): Promise<Record<UserToken, IPeerReviewRowInfo>> {
    const peerReviewRowInfos: Record<UserToken, IPeerReviewRowInfo> = {};
    const [peerReviews] = await this.peerReviewsService.findAndCount({
      where: {
        reviewCycleToken,
        user: { token: In(participantTokens) },
      },
      relations: {
        user: true,
        approvedPeers: true,
        selectedPeers: true,
      },
    });
    const [requests] = await this.feedbackRequestService.findAndCount({
      where: [
        {
          reviewCycleToken,
          receiverToken: In(participantTokens),
          type: FeedbackType.TEMPLATE,
        },
        {
          reviewCycleToken,
          giverToken: In(participantTokens),
          type: FeedbackType.TEMPLATE,
        },
      ],
      relations: {
        feedback: true,
        receiver: true,
        giver: true,
      },
    });
    for (const participantToken of participantTokens) {
      const peerReview = peerReviews.find(
        (peerReview) => peerReview.user.token === participantToken,
      );
      peerReviewRowInfos[participantToken] = computePeerReviewInfo(
        participantToken,
        requests,
        peerReview,
      );
    }

    return peerReviewRowInfos;
  }

  async getTasks(
    reviewCycleToken: ReviewCycleToken,
    participantToken: UserToken,
  ) {
    const [tasks] = await this.tasksService.findAndCount({
      where: {
        type: TaskType.FEEDBACK_REQUEST,
        reviewCycleToken,
        assignedToken: participantToken,
        completedDate: IsNull(),
        declinedDate: IsNull(),
      },
      relations: [
        'feedbackRequests',
        'feedbackRequests.feedback',
        'reviewCycle',
      ],
    });
    const userTokens = tasks.flatMap((task) =>
      [
        task.assignedToken,
        task.feedbackRequests?.[0]?.receiverToken,
        task.feedbackRequests?.[0]?.giverToken,
        task.feedbackRequests?.[0]?.requesterToken,
      ].filter(isUserToken),
    );
    const userMap = await this.usersService.createUserMap(userTokens);
    return { tasks, userMap };
  }

  async deleteReviewCycleNotification(
    currentUser: ISessionUserSnapshot,
    reviewCycleToken: ReviewCycleToken,
    type: ReviewCycleEventType,
  ) {
    await this.dataSource.transaction(
      async (entityManager: TransactionalEntityManager) => {
        const eventRepository = entityManager.getRepository(ReviewCycleEvent);
        const event = await eventRepository.findOne({
          where: {
            type,
            reviewCycleToken,
            organizationToken: currentUser.organizationToken,
          },
        });
        if (!event) {
          return;
        }
        await eventRepository.remove(event);

        await this.scheduledEventsService.delete(
          event.eventToken,
          event.organizationToken,
          entityManager,
        );
      },
    );
  }

  async editReviewCycleNotification(
    currentUser: ISessionUserSnapshot,
    reviewCycleToken: ReviewCycleToken,
    request: UpdateReviewCycleNotificationsRequest,
  ) {
    await this.dataSource.transaction(
      async (entityManager: TransactionalEntityManager) => {
        const repository = entityManager.getRepository(ReviewCycle);
        const eventRepository = entityManager.getRepository(ReviewCycleEvent);

        const reviewCycle = await repository.findOne({
          where: {
            token: reviewCycleToken,
            organizationToken: currentUser.organizationToken,
          },
          relations: ['events'],
        });
        if (!reviewCycle) {
          throw new NotFoundException();
        }

        const { type, update } = request;
        const payload: ReviewCycleEventJobData = {
          eventType: type,
          reviewCycleToken: reviewCycle.token,
          organizationToken: reviewCycle.organizationToken,
        };
        const reviewCycleEvent = reviewCycle.events.find(
          (rce) => rce.type === type,
        );
        if (!reviewCycleEvent) {
          const event = await this.scheduledEventsService.insert(
            update,
            ScheduledEventType.REVIEW_CYCLE,
            reviewCycle.organizationToken,
            JSON.stringify(payload),
            entityManager,
          );
          await eventRepository.save({
            token: ReviewCycleEvent.generateToken(),
            organizationToken: currentUser.organizationToken,
            reviewCycleToken: reviewCycle.token,
            type,
            event: event as IAutoScheduledEvent,
          });
        } else {
          await this.scheduledEventsService.update(
            reviewCycleEvent.eventToken,
            update,
            entityManager,
          );
        }
      },
    );
  }

  async getBatchEvent(
    token: ReviewCycleBatchEventToken,
    organizationToken: OrganizationToken,
  ): Promise<IReviewCycleBatchEvent | null> {
    return await this.reviewCycleBatchEvents.findOneBy({
      token,
      organizationToken,
    });
  }

  async deleteReviewCycleBatchEvent(
    currentUser: ICustomerUserSnapshot,
    reviewCycleToken: ReviewCycleToken,
    reviewCycleBatchEventToken: ReviewCycleBatchEventToken,
  ): Promise<void> {
    await this.dataSource.transaction(async (em) => {
      const batchRepository = em.getRepository(ReviewCycleBatchEvent);
      const batch = await batchRepository.findOneBy({
        token: reviewCycleBatchEventToken,
        organizationToken: currentUser.organizationToken,
        reviewCycleToken,
      });
      if (!batch) {
        return;
      }
      await batchRepository.remove(batch);
      await this.scheduledEventsService.delete(
        batch.scheduledEventToken,
        currentUser.organizationToken,
        em,
      );
    });
  }

  async updateReviewCycleBatchEvent(
    currentUser: ICustomerUserSnapshot,
    reviewCycleToken: ReviewCycleToken,
    reviewCycleBatchEventToken: ReviewCycleBatchEventToken,
    events: ReviewCycleEventType[],
    schedule: IAutoScheduledEventUpdate,
  ): Promise<void> {
    const exists = await this.dataSource.transaction(async (em) => {
      const batchRepository = em.getRepository(ReviewCycleBatchEvent);
      const batch = await batchRepository.findOneBy({
        token: reviewCycleBatchEventToken,
        organizationToken: currentUser.organizationToken,
        reviewCycleToken,
      });
      if (!batch) {
        return false;
      }

      batch.events = events;
      await batchRepository.save(batch);
      await this.scheduledEventsService.update(
        batch.scheduledEventToken,
        schedule,
        em,
      );

      return true;
    });

    if (!exists) {
      throw new NotFoundException();
    }
  }

  async createReviewCycleBatchEvent(
    currentUser: ISessionUserSnapshot,
    reviewCycleToken: ReviewCycleToken,
    events: ReviewCycleEventType[],
    schedule: IAutoScheduledEventUpdate,
  ): Promise<void> {
    await this.dataSource.transaction(async (em) => {
      await this.insertReviewCycleBatchEvent(
        currentUser.organizationToken,
        reviewCycleToken,
        events,
        schedule,
        em,
      );
    });
  }

  private async insertReviewCycleBatchEvent(
    organizationToken: OrganizationToken,
    reviewCycleToken: ReviewCycleToken,
    events: ReviewCycleEventType[],
    schedule: IAutoScheduledEventUpdate,
    em: TransactionalEntityManager,
  ) {
    const batchRepository = em.getRepository(ReviewCycleBatchEvent);
    const token = ReviewCycleBatchEvent.generateToken();
    const jobData: ReviewCycleBatchEventJobData = {
      reviewCycleBatchEventToken: token,
      organizationToken,
    };

    const scheduledEvent = await this.scheduledEventsService.insert(
      schedule,
      ScheduledEventType.REVIEW_CYCLE_BATCH,
      organizationToken,
      JSON.stringify(jobData),
      em,
    );

    await batchRepository.save({
      token,
      organizationToken,
      reviewCycleToken,
      events,
      scheduledEventToken: scheduledEvent.token,
    });
  }

  async reviewCyclePreview(
    reviewCycleToken: ReviewCycleToken,
    reviewCycleComponentType: ReviewCycleComponentType,
    userToken: UserToken,
    organizationToken: OrganizationToken,
  ) {
    const reviewCycle = await this.reviewCycles.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken,
      },
    });
    if (!reviewCycle) {
      throw new NotFoundException();
    }

    const user = await this.usersService.getOrganizationUser(
      userToken,
      organizationToken,
    );

    let questionSetToken;
    let productName;
    let authorToken;
    let author;
    switch (reviewCycleComponentType) {
      case ReviewCycleComponentType.SELF:
        questionSetToken = reviewCycle.selfReflectionQuestionSetToken;
        productName = reviewCycle.selfReflectionProductName;
        authorToken = userToken;
        author = user;
        break;
      case ReviewCycleComponentType.MANAGER:
        questionSetToken = reviewCycle.managerReflectionQuestionSetToken;
        productName = reviewCycle.managerReviewProductName;
        authorToken = 'u_author';
        author = null;
        break;
      default:
        throw new BadRequestException();
    }

    const now = new Date();
    const reflection: IReflection = {
      token: 'r_preview',
      title: reviewCycle.name,
      organizationToken: reviewCycle.organizationToken,
      accomplishments: [],
      authorToken,
      author,
      receiverToken: userToken,
      receiver: user,
      startDate: now,
      endDate: now,
      reviewCycleToken,
      reviewCycle,
      includeWork: false,
      includePrivateNote: false,
      questionSetToken,
      productName,
      privateNote: '',
      textContext: '',
      tags: [],
      responses: [],
      canEdit: true,
      createdDate: now,
      updatedDate: now,
      state: ReflectionState.DRAFT,
    };

    const questionSet = await this.questionSetsService.getByToken(
      questionSetToken,
    );

    return {
      reflection,
      questionSet,
      reactions: {
        reactionSummaryMap: {},
        userMap: {},
      },
      counterpartResponses: {},
    };
  }

  private async newCycleSchedulingModel(organizationToken: OrganizationToken) {
    return await this.featuresService.booleanValue(
      Feature.ENABLE_NEW_CYCLE_SCHEDULING,
      organizationToken,
    );
  }
}

const reviewCycleDiff = (
  existing: IReviewCycle,
  updated: IReviewCycle,
): IReviewCycleDiff => {
  const cycleChanged = !isEqual(
    cycleStartDate(existing),
    cycleStartDate(updated),
  );

  const releaseChanged =
    existing.peerReviewCycleEnabled !== updated.peerReviewCycleEnabled ||
    existing.managerReflectionCycleEnabled !==
      updated.managerReflectionCycleEnabled ||
    getReleaseDate(existing)?.getTime() !== getReleaseDate(updated)?.getTime();

  const peerFeedbackChanged =
    existing.peerReviewCycleEnabled !== updated.peerReviewCycleEnabled ||
    !isEqualDateOrDateString(
      existing.peerSelectionStartDate,
      updated.peerSelectionStartDate,
    ) ||
    !isEqualDateOrDateString(
      existing.peerSelectionEndDate,
      updated.peerSelectionEndDate,
    ) ||
    !isEqualDateOrDateString(
      existing.peerApprovalStartDate,
      updated.peerApprovalStartDate,
    ) ||
    !isEqualDateOrDateString(
      existing.peerApprovalEndDate,
      updated.peerApprovalEndDate,
    ) ||
    !isEqualDateOrDateString(
      existing.peerFeedbackStartDate,
      updated.peerFeedbackStartDate,
    ) ||
    !isEqualDateOrDateString(
      existing.peerFeedbackEndDate,
      updated.peerFeedbackEndDate,
    );

  const upwardFeedbackChanged =
    existing.upwardReviewCycleEnabled !== updated.upwardReviewCycleEnabled ||
    !isEqualDateOrDateString(
      existing.upwardFeedbackStartDate,
      updated.upwardFeedbackStartDate,
    ) ||
    !isEqualDateOrDateString(
      existing.upwardFeedbackEndDate,
      updated.upwardFeedbackEndDate,
    );

  const selfReviewChanged =
    existing.selfReflectionCycleEnabled !==
      updated.selfReflectionCycleEnabled ||
    !isEqualDateOrDateString(
      existing.selfReviewStartDate,
      updated.selfReviewStartDate,
    ) ||
    !isEqualDateOrDateString(
      existing.selfReviewEndDate,
      updated.selfReviewEndDate,
    );

  const managerReviewChanged =
    existing.managerReflectionCycleEnabled !==
      updated.managerReflectionCycleEnabled ||
    !isEqualDateOrDateString(
      existing.managerReviewStartDate,
      updated.managerReviewStartDate,
    ) ||
    !isEqualDateOrDateString(
      existing.managerReviewEndDate,
      updated.managerReviewEndDate,
    );

  return {
    cycleChanged,
    peerFeedbackChanged,
    upwardFeedbackChanged,
    selfReviewChanged,
    managerReviewChanged,
    releaseChanged,
  };
};

interface IReviewCycleDiff {
  cycleChanged: boolean;
  peerFeedbackChanged: boolean;
  upwardFeedbackChanged: boolean;
  selfReviewChanged: boolean;
  managerReviewChanged: boolean;
  releaseChanged: boolean;
}

const notificationDate = (date: Date, notificationHour: number) => {
  const notificationDate = new Date(date);
  notificationDate.setHours(notificationHour, 0, 0, 0);
  return notificationDate;
};

const computePeerReviewInfo = (
  participantToken: UserToken,
  requests: FeedbackRequest[],
  peerReview?: IPeerReview,
): IPeerReviewRowInfo => {
  const byReceiver = groupBy(requests, 'receiverToken');
  const byGiver = groupBy(requests, 'giverToken');

  const peers =
    peerReview?.approvedPeers?.length > 0
      ? peerReview?.approvedPeers
      : peerReview?.selectedPeers;
  const peersSummary = peers?.map((peer) => peer.name).join(', ');

  const peerRequests = byGiver[participantToken] ?? [];
  const peerFeedbackGiven = peerRequests
    .map((request) => request.feedback)
    .filter((feedback) => !!feedback);
  const peersIncompleteRequests = peerRequests
    .filter((request) => !request.feedback)
    .map((request) => request.receiver);
  const peerRequestsSummary =
    peersIncompleteRequests.length === 0
      ? null
      : `Peers waiting for feedback: ${peersIncompleteRequests
          ?.map((peer) => peer.name)
          .join(', ')}`;

  const peerRequestsSent = byReceiver[participantToken] ?? [];
  const peerFeedbackReceived = peerRequestsSent
    .filter((request) => !!request.feedback)
    .map((request) => request.feedback);
  const peersMissingFeedback = peerRequestsSent
    .filter((request) => !request.feedback && request.giver)
    .map((request) => request.giver);
  const peersFeedbackSummary =
    peersMissingFeedback.length === 0
      ? null
      : `Missing feedback from ${peersMissingFeedback
          ?.map((peer) => peer.name)
          .join(', ')}`;

  return {
    peerReviewToken: peerReview?.token,
    peersSummary,
    peerRequestsSent: peerRequestsSent.length,
    peersFeedbackSummary,
    peerRequestsSummary,
    peerRequestsReceived: peerRequests.length,
    peerFeedbackGiven: peerFeedbackGiven.length,
    peerFeedbackReceived: peerFeedbackReceived.length,
    peersSelected:
      peerReview?.selectedPeers?.length > 0
        ? peerReview?.selectedPeers?.length
        : undefined,
    peersApproved:
      peerReview?.approvedPeers?.length > 0
        ? peerReview?.approvedPeers?.length
        : undefined,
    peerSharedCount: peerReview?.feedbackReleasedDate ? 1 : 0,
    feedbackReleasedDate: peerReview?.feedbackReleasedDate,
  };
};

const computeUpwardReviewInfo = (
  participantToken: UserToken,
  requests: FeedbackRequest[],
  upwardReview?: IUpwardReview,
): IUpwardFeedbacRowInfo => {
  const byReceiver = groupBy(requests, 'receiverToken');
  const byGiver = groupBy(requests, 'giverToken');
  const reportsSummary = upwardReview?.approvedReports
    ?.map((report) => report.name)
    ?.join(', ');
  const feedbackRequests = byGiver[participantToken] ?? [];
  const upwardFeedbackGiven = feedbackRequests
    .map((request) => request.feedback)
    .filter((feedback) => !!feedback);
  const reportsIncompleteRequests = feedbackRequests
    .filter((request) => !request.feedback)
    .map((request) => request.receiver);
  const upwardRequestsSummary =
    reportsIncompleteRequests.length === 0
      ? null
      : `Peers waiting for feedback: ${reportsIncompleteRequests
          ?.map((peer) => peer.name)
          .join(', ')}`;

  const feedbackRequestsSent = byReceiver[participantToken] ?? [];
  const upwardFeedbackReceived = feedbackRequestsSent
    .filter((request) => !!request.feedback)
    .map((request) => request.feedback);
  const reportsMissingFeedback = feedbackRequestsSent
    .filter((request) => !request.feedback && request.giver)
    .map((request) => request.giver);
  const reportsFeedbackSummary =
    reportsMissingFeedback.length === 0
      ? null
      : `Missing feedback from ${reportsMissingFeedback
          ?.map((peer) => peer.name)
          .join(', ')}`;

  return {
    upwardReviewToken: upwardReview?.token,
    upwardRequestsSent: feedbackRequestsSent.length,
    reportsFeedbackSummary,
    upwardRequestsSummary,
    upwardRequestsReceived: feedbackRequests.length,
    upwardFeedbackGiven: upwardFeedbackGiven.length,
    upwardFeedbackReceived: upwardFeedbackReceived.length,
    approvedReports: upwardReview?.approvedReports?.length,
    reportsSummary,
    upwardSharedCount: upwardReview?.feedbackReleasedDate ? 1 : 0,
    upwardFeedbackReleasedDate: upwardReview?.feedbackReleasedDate,
  };
};
