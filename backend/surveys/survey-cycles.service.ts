import { AccessService } from '@backend/access/access.service';
import { ActivityService } from '@backend/activity/activity.service';
import { CheckinActivityEventType } from '@backend/activity/activity_event.entity';
import { mockQuestionResponses } from '@backend/common/mockQuestionResponses';
import { TransactionalEntityManager } from '@backend/common/typeorm';
import { IEmailTemplateParams } from '@backend/email/email.service';
import { EventsService } from '@backend/events/events.service';
import { FeaturesService } from '@backend/features/features.service';
import { SurveyEventType } from '@backend/job_queues/SurveyEventScheduler';
import { OrganizationsService } from '@backend/organizations/organizations.service';
import { Question } from '@backend/questions/question.entity';
import { QuestionResponse } from '@backend/questions/question_response.entity';
import { QuestionsService } from '@backend/questions/questions.service';
import { ScheduledEventsService } from '@backend/scheduled_events/scheduled_events.service';
import { BlockBuilder, actionButton, linkButton } from '@backend/slack/blocks';
import { internalMetaLinks } from '@backend/slack/internalMetaLinks';
import { SlackNotificationsService } from '@backend/slack/notifications/slack_notifications.service';
import { ButtonAction } from '@backend/slack_interactions/interactions';
import { TasksService } from '@backend/tasks/tasks.service';
import {
  IUserNotification,
  UserNotificationsService,
} from '@backend/user-notifications/user-notifications.service';
import { UsersService } from '@backend/users/users.service';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QuestionType } from '@shared/QuestionType';
import { EventSource, createSurveySubmittedEvent } from '@shared/events';
import { exhaustiveCheck } from '@shared/exhaustiveCheck';
import { Feature } from '@shared/features';
import { formatDate } from '@shared/formatDate';
import { mapByToken } from '@shared/mapByToken';
import { NotificationType } from '@shared/notitifications';
import { IQuestionResponse } from '@shared/question_response';
import { IQuestion, QuestionToken, isQuestionToken } from '@shared/questions';
import {
  FavorabilityDirection,
  RatingTrend,
  RatingTrendItem,
  RatingTrendMap,
} from '@shared/rating_scales';
import {
  IAutoScheduledEvent,
  ScheduledEventType,
  ScheduledEventUpdate,
  eventDate,
} from '@shared/scheduled_event';
import {
  IEngagementParticipantSummary,
  IEngagementQuestionSummary,
  IEngagementSummary,
  IExportRatingResponseRow,
  IExportTrendRow,
  IListSurveysResponse,
  ISurveyCycle,
  ISurveyCycleTeamSummary,
  ISurveyParticipant,
  ISurveySummaryRow,
  ITeamSurveySummaryResponse,
  SurveyCycleToken,
  SurveyExportType,
  SurveyParticipantToken,
  SurveyRecurrence,
  SurveySectionType,
  SurveyType,
  SurveyTypeLabels,
  isSurveySectionType,
} from '@shared/surveys';
import {
  CUSTOMER_USER_ROLES,
  IOrganizationMember,
  IUser,
  OrganizationToken,
  TaskToken,
  TaskType,
  TeamToken,
  UserToken,
} from '@shared/types';
import { Button } from '@slack/types';
import { endOfDay, format } from 'date-fns';
import {
  capitalize,
  cloneDeep,
  countBy,
  groupBy,
  omit,
  reverse,
  sortBy,
  sum,
  sumBy,
  uniq,
} from 'lodash';
import pluralize from 'pluralize';
import {
  ArrayContains,
  DataSource,
  DeepPartial,
  EntityManager,
  Equal,
  FindManyOptions,
  FindOptionsWhere,
  In,
  IsNull,
  LessThanOrEqual,
  Not,
  Repository,
} from 'typeorm';

import { cloneScheduledEvent } from '../scheduled_events/cloneScheduledEvent';
import { generateExportEngagementXlsx } from './generateExportEngagementXlsx';
import {
  generateExportIndividualCsv,
  generateExportQualitativeCsv,
  generateExportRatingsCsv,
  generateExportTrendsCsv,
} from './generateSurveyExportCsv';
import { SurveyCycle } from './survey-cycle.entity';
import { SurveyParticipant } from './survey-participant.entity';

const SURVEY_CYCLE_RELATIONS = {
  startEvent: true,
  endEvent: true,
  reminderEvent: true,
  finalReminderEvent: true,
  owner: true,
};

@Injectable()
export class SurveyCyclesService {
  private readonly logger = new Logger(SurveyCyclesService.name);
  constructor(
    @InjectRepository(SurveyCycle)
    private readonly cycles: Repository<SurveyCycle>,
    @InjectRepository(SurveyParticipant)
    private readonly participants: Repository<SurveyParticipant>,
    private readonly usersService: UsersService,
    private readonly tasksService: TasksService,
    private readonly dataSource: DataSource,
    private readonly userNotificationsService: UserNotificationsService,
    private readonly questionsService: QuestionsService,
    private readonly scheduledEventsService: ScheduledEventsService,
    private readonly eventsService: EventsService,
    private readonly slackNotificationsService: SlackNotificationsService,
    private readonly organizationsService: OrganizationsService,
    private readonly activityService: ActivityService,
    private readonly featuresService: FeaturesService,
    private readonly accessService: AccessService,
  ) {}

  async canAccess(surveyCycleToken: SurveyCycleToken, user: IUser) {
    const surveyExists = await this.cycles.exist({
      where: {
        token: Equal(surveyCycleToken),
        organizationToken: user.organizationToken,
      },
    });

    return !!surveyExists;
  }

  async listAll(
    organizationToken: OrganizationToken,
  ): Promise<IListSurveysResponse> {
    const cycles = await this.cycles.find({
      where: {
        organizationToken: Equal(organizationToken),
      },
      relations: {
        participants: true,
        questions: true,
        owner: true,
      },
      order: {
        createdDate: 'DESC',
      },
    });

    return { rows: cycles.map(summarizeSurveyCycle) };
  }

  async listRelevant(
    userToken: UserToken,
    organizationToken: OrganizationToken,
  ): Promise<IListSurveysResponse> {
    let cycles = await this.cycles.find({
      where: [
        {
          participants: { user: { managerTokens: ArrayContains([userToken]) } },
          startedDate: Not(IsNull()),
        },
      ],
      relations: {
        participants: {
          user: true,
        },
        questions: true,
      },
      order: { startedDate: 'DESC' },
    });

    const adminOnlyAnonymousSurveys = await this.featuresService.booleanValue(
      Feature.ADMIN_ONLY_ANONYMOUS_SURVEYS,
      organizationToken,
    );
    if (adminOnlyAnonymousSurveys) {
      cycles = cycles.filter((c) => !c.anonymous);
    }

    return { rows: cycles.map(summarizeSurveyCycle) };
  }

  async getTeamCheckins(
    managerToken: UserToken,
  ): Promise<ISurveyParticipant[]> {
    const whereCommon: FindOptionsWhere<SurveyParticipant> = {
      submittedDate: Not(IsNull()),
      cycle: {
        type: SurveyType.CHECK_IN,
      },
    };
    const participants = await this.participants.find({
      where: [
        {
          user: { managerTokens: ArrayContains([managerToken]) },
          ...whereCommon,
        },
        {
          user: { token: Equal(managerToken) },
          ...whereCommon,
        },
      ],
      relations: {
        user: true,
        cycle: true,
      },
      order: { submittedDate: 'DESC' },
    });

    return participants;
  }

  async getTeamSummary(
    surveyCycleToken: SurveyCycleToken,
    currentUserToken: UserToken,
    organizationToken: OrganizationToken,
    targetUserToken?: UserToken,
  ) {
    if (targetUserToken && currentUserToken !== targetUserToken) {
      await this.accessService.assertUserReadAccess(
        targetUserToken,
        currentUserToken,
      );
    }
    const userToken = targetUserToken ?? currentUserToken;

    const cycles = await this.cycles.find({
      where: [
        {
          token: Equal(surveyCycleToken),
          participants: { user: { managerTokens: ArrayContains([userToken]) } },
          startedDate: Not(IsNull()),
        },
      ],
      relations: {
        participants: {
          user: true,
        },
      },
      order: { startedDate: 'DESC' },
    });
    const surveyCycle = cycles[0];
    if (!surveyCycle) {
      throw new BadRequestException();
    }

    await this.augmentParticipantResponses([surveyCycle]);
    await this.augmentQuestions([surveyCycle]);

    const trendCorrelationToken =
      surveyCycle.correlationToken ?? surveyCycle.token;
    const { participantMap, participantRatingTrendMaps } =
      await this.getParticipantRatingTrendMaps(
        trendCorrelationToken,
        userToken,
      );

    const adminOnlyAnonymousSurveys = await this.featuresService.booleanValue(
      Feature.ADMIN_ONLY_ANONYMOUS_SURVEYS,
      organizationToken,
    );

    const averageRatingTrendMap =
      surveyCycle.anonymous && adminOnlyAnonymousSurveys
        ? {}
        : await this.getAverageRatingTrendMaps(
            trendCorrelationToken,
            undefined,
            userToken,
          );

    const totalParticipants = surveyCycle.participants.length;

    const summaries =
      surveyCycle.anonymous && adminOnlyAnonymousSurveys
        ? {}
        : this.createQuestionSummaries(surveyCycle);
    if (surveyCycle.anonymous) {
      surveyCycle.participants = [];
    }

    const response: ITeamSurveySummaryResponse = {
      surveyCycle,
      summaries,
      averageRatingTrendMap,
      totalParticipants,
      participants: [],
      participantMap: {},
      participantRatingTrendMaps: {},
    };
    if (!surveyCycle.anonymous) {
      response.participants = surveyCycle.participants;
      response.participantMap = participantMap;
      response.participantRatingTrendMaps = participantRatingTrendMaps;
    }

    return response;
  }

  async getTeamSummaries(
    surveyCycleToken: SurveyCycleToken,
    organizationToken: OrganizationToken,
  ) {
    const surveyCycle = await this.findOne({
      where: {
        token: Equal(surveyCycleToken),
        organizationToken,
      },
      relations: {
        participants: {
          user: {
            teams: {
              manager: true,
            },
          },
        },
      },
    });
    if (!surveyCycle) {
      throw new BadRequestException();
    }

    await this.augmentParticipantResponses([surveyCycle]);
    await this.augmentQuestions([surveyCycle]);
    const teamSummaries: Record<TeamToken, ISurveyCycleTeamSummary> = {};

    if (surveyCycle.anonymous) {
      // Before we can return this, we need logic in place to ensure that there
      // is a minimum number of participants in a team to display it.
      return {
        surveyCycle,
        teamSummaries: {},
      };
    }

    for (const participant of surveyCycle.participants) {
      for (const team of participant.user.teams ?? []) {
        if (!teamSummaries[team.token]) {
          teamSummaries[team.token] = {
            team,
            totalCompleted: 0,
            totalParticipants: 0,
          };
        }

        teamSummaries[team.token].totalParticipants++;
        if (participant.submittedDate) {
          teamSummaries[team.token].totalCompleted++;
        }
      }
    }

    return {
      surveyCycle,
      teamSummaries,
    };
  }

  private async getParticipantRatingTrendMaps(
    correlationToken: SurveyCycleToken,
    userToken: UserToken,
  ) {
    const cycles = await this.cycles.find({
      where: [
        {
          anonymous: false,
          correlationToken: Equal(correlationToken),
          participants: { user: { managerTokens: ArrayContains([userToken]) } },
          startedDate: Not(IsNull()),
        },
        {
          anonymous: false,
          correlationToken: Equal(correlationToken),
          participants: { user: { token: userToken } },
          startedDate: Not(IsNull()),
        },
      ],
      relations: {
        ...SURVEY_CYCLE_RELATIONS,
        participants: { user: true },
      },
      order: { startedDate: 'ASC' },
    });
    await this.augmentParticipantResponses(cycles);
    await this.augmentQuestions(cycles);

    const participantMap: Record<SurveyParticipantToken, IUser> = {};
    const emptyTrend: RatingTrend = [];
    for (const cycle of cycles) {
      const cycleDate = formatDate(cycle.startedDate as any);
      emptyTrend.push({
        key: cycle.token,
        date: cycleDate,
        rating: null,
        responseCount: null,
        participantCount: cycle.participants.length,
      });
    }

    const questionCorrelationMap: Record<QuestionToken, QuestionToken> = {};
    const emptyTrendMap: RatingTrendMap = {};
    for (const cycle of cycles) {
      for (const question of cycle.questions) {
        if (question.type !== QuestionType.RATING) {
          continue;
        }

        if (!emptyTrendMap[question.correlationToken as any]) {
          emptyTrendMap[question.correlationToken as any] =
            cloneDeep(emptyTrend);
        }
        questionCorrelationMap[question.token] =
          question.correlationToken as any;
      }
    }

    const participantRatingTrendMaps: Record<UserToken, RatingTrendMap> = {};
    for (const cycle of cycles) {
      for (const participant of cycle.participants) {
        participantMap[participant.token] = participant.user;
        if (!participantRatingTrendMaps[participant.userToken]) {
          participantRatingTrendMaps[participant.userToken] =
            cloneDeep(emptyTrendMap);
        }

        const responses = participant.responses ?? [];

        for (const response of responses) {
          const trendMap = participantRatingTrendMaps[participant.userToken];
          const correlationToken =
            questionCorrelationMap[response.questionToken as any];
          const questionTrend = trendMap[correlationToken];
          // if empty trend doesn't exist it means it's not a rating question
          if (!questionTrend) {
            continue;
          }

          const cycleTrendItem: RatingTrendItem = questionTrend.find(
            (item) => item.key === cycle.token,
          ) as any;
          cycleTrendItem.rating = response.rating ?? null;
        }
      }
    }

    return { participantMap, participantRatingTrendMaps };
  }

  private async getAverageRatingTrendMaps(
    correlationToken: SurveyCycleToken,
    startedDate?: Date,
    managerToken?: UserToken,
    forExport = false,
  ) {
    const loadSpecificParticipants = !!managerToken;
    let cycles = await this.cycles.find({
      where: {
        correlationToken: Equal(correlationToken),
        participants: loadSpecificParticipants
          ? {
              user: { managerTokens: ArrayContains([managerToken]) },
            }
          : undefined,
        startedDate: startedDate ? LessThanOrEqual(startedDate) : Not(IsNull()),
      },
      relations: {
        participants: loadSpecificParticipants ? { user: true } : undefined,
      },
      order: { startedDate: 'DESC' },
      take: 24,
    });
    cycles = reverse(cycles);

    if (loadSpecificParticipants) {
      await this.augmentParticipantResponses(cycles);
    } else {
      await this.augmentParticipants(cycles);
    }

    await this.augmentQuestions(cycles);

    const emptyTrend: RatingTrend = [];
    for (const cycle of cycles) {
      const cycleDate = forExport
        ? format(cycle.startedDate as any, 'yyyy-MM-dd')
        : formatDate(cycle.startedDate as any);
      emptyTrend.push({
        key: cycle.token,
        date: cycleDate,
        rating: null,
        responseCount: null,
        participantCount: null,
      });
    }

    const averageRatingTrendMap: Record<QuestionToken, RatingTrend> = {};

    const questionCorrelationMap: Record<QuestionToken, QuestionToken> = {};
    const emptyTrendMap: RatingTrendMap = {};
    for (const cycle of cycles) {
      for (const question of cycle.questions) {
        if (question.type !== QuestionType.RATING) {
          continue;
        }

        const questionCorrelationToken =
          question.correlationToken ?? question.token;
        if (!emptyTrendMap[questionCorrelationToken as any]) {
          emptyTrendMap[questionCorrelationToken as any] =
            cloneDeep(emptyTrend);
        }
        questionCorrelationMap[question.token] =
          questionCorrelationToken as any;
      }
    }

    type QuestionResponses = Record<QuestionToken, number[]>;
    type QuestionAverage = Record<QuestionToken, number>;
    const correlationTokens = uniq(Object.values(questionCorrelationMap));
    for (const correlationToken of correlationTokens) {
      averageRatingTrendMap[correlationToken] = [];
    }

    const cycleQuestionResponses: Record<SurveyCycleToken, QuestionAverage> =
      {};
    for (const cycle of cycles) {
      const questionResponses: QuestionResponses = {};
      for (const participant of cycle.participants) {
        const responses = participant.responses ?? [];
        for (const response of responses) {
          if (response.rating === undefined) {
            continue;
          }

          const correlationToken =
            questionCorrelationMap[response.questionToken as any];
          if (!questionResponses[correlationToken]) {
            questionResponses[correlationToken] = [];
          }

          questionResponses[correlationToken].push(response.rating as any);
        }
      }
      cycleQuestionResponses[cycle.token] = {};
      const cycleDate = forExport
        ? format(cycle.startedDate as any, 'yyyy-MM-dd')
        : formatDate(cycle.startedDate as any);
      for (const correlationToken of correlationTokens) {
        if (questionResponses[correlationToken]?.length > 0) {
          averageRatingTrendMap[correlationToken].push({
            key: cycle.token,
            date: cycleDate,
            rating:
              sum(questionResponses[correlationToken]) /
              questionResponses[correlationToken].length,
            responseCount: questionResponses[correlationToken].length,
            participantCount: cycle.participants.length,
          });
        } else {
          averageRatingTrendMap[correlationToken].push({
            key: cycle.token,
            date: cycleDate,
            rating: null,
            responseCount: 0,
            participantCount: cycle.participants.length,
          });
        }
      }
    }

    return averageRatingTrendMap;
  }

  async getCycleDetails(
    surveyCycleToken: SurveyCycleToken,
    includeParticipants = true,
    includeResponses = true,
    includeQuestions = true,
  ) {
    const cycle = await this.findOne({
      where: {
        token: Equal(surveyCycleToken),
      },
      relations: {
        startEvent: true,
        endEvent: true,
        reminderEvent: true,
        finalReminderEvent: true,
        owner: true,
      },
    });
    if (!cycle) {
      return null;
    }

    if (includeParticipants) {
      await this.augmentParticipants([cycle], includeResponses);
    }

    if (includeQuestions) {
      await this.augmentQuestions([cycle]);
    }

    return cycle;
  }

  private async augmentParticipants(
    surveyCycles: SurveyCycle[],
    includeResponses = true,
    entityManager?: EntityManager,
  ) {
    const surveyCycleMap = mapByToken(surveyCycles);
    const surveyCycleTokens = Array.from(surveyCycleMap.keys());
    const repository = entityManager
      ? entityManager.getRepository(SurveyCycle)
      : this.cycles;
    const cyclesWithQuestions = await repository.find({
      where: {
        token: In(surveyCycleTokens),
      },
      relations: {
        participants: {
          user: true,
          responses: includeResponses,
        },
      },
    });
    for (const cycle of cyclesWithQuestions) {
      const existingCycle = surveyCycleMap.get(cycle.token);
      if (existingCycle) {
        existingCycle.participants = cycle.participants;
      }
    }
  }

  // Augment already loaded SurveyCycle.participants with their `responses`.
  private async augmentParticipantResponses(surveyCycles: SurveyCycle[]) {
    const surveyCycleMap = mapByToken(surveyCycles);
    const surveyCycleTokens = Array.from(surveyCycleMap.keys());
    const cyclesWithQuestions = await this.cycles.find({
      where: {
        token: In(surveyCycleTokens),
      },
      relations: {
        participants: {
          responses: true,
        },
      },
    });
    for (const cycle of cyclesWithQuestions) {
      const existingCycle = surveyCycleMap.get(cycle.token);
      if (existingCycle) {
        const participantsByToken = mapByToken(existingCycle.participants);
        for (const participant of cycle.participants) {
          const existingParticipant = participantsByToken.get(
            participant.token,
          );
          if (existingParticipant) {
            existingParticipant.responses = participant.responses;
          }
        }
      }
    }
  }

  private async augmentQuestions(surveyCycles: SurveyCycle[]) {
    const surveyCycleMap = mapByToken(surveyCycles);
    const surveyCycleTokens = Array.from(surveyCycleMap.keys());
    const cyclesWithQuestions = await this.cycles.find({
      where: {
        token: In(surveyCycleTokens),
      },
      relations: {
        questions: {
          scale: true,
        },
      },
    });
    for (const cycle of cyclesWithQuestions) {
      const existingCycle = surveyCycleMap.get(cycle.token);
      if (existingCycle) {
        existingCycle.questions = cycle.questions;
      }
    }
  }

  findOne(options: FindManyOptions<SurveyCycle>) {
    return this.cycles.findOne(options);
  }

  findOneParticipant(options: FindManyOptions<SurveyParticipant>) {
    return this.participants.findOne(options);
  }

  async findAllEndedByCorrelationToken(
    correlationToken: SurveyCycleToken,
    organizationToken: OrganizationToken,
  ): Promise<SurveyCycle[]> {
    const cycles = await this.cycles.find({
      where: {
        correlationToken: Equal(correlationToken),
        organizationToken: Equal(organizationToken),
        endedDate: Not(IsNull()),
      },
      order: { startedDate: 'ASC' },
    });
    await this.augmentParticipants(cycles, true);
    await this.augmentQuestions(cycles);
    return cycles;
  }

  async remove(token: SurveyCycleToken) {
    await this.cycles.softRemove({ token });
  }

  async updateName(token: SurveyCycleToken, name: string) {
    const cycle = await this.cycles.findOne({
      where: {
        token,
      },
      relations: {
        startEvent: true,
        reminderEvent: true,
        finalReminderEvent: true,
        endEvent: true,
      },
    });
    if (!cycle) {
      throw new NotFoundException();
    }

    cycle.name = name;
    return await this.cycles.save(cycle);
  }

  async update(
    token: SurveyCycleToken,
    startEvent: ScheduledEventUpdate,
    reminderEvent: ScheduledEventUpdate | null,
    finalReminderEvent: ScheduledEventUpdate | null,
    endEvent: ScheduledEventUpdate,
    anonymous: boolean,
    recurrence?: SurveyRecurrence | null,
  ) {
    if (!token) {
      throw new BadRequestException();
    }

    await this.dataSource.transaction(async (entityManager) => {
      const cyclesRepository = entityManager.getRepository(SurveyCycle);
      const cycle = await cyclesRepository.findOne({
        where: {
          token,
        },
        relations: {
          startEvent: true,
          reminderEvent: true,
          finalReminderEvent: true,
          endEvent: true,
        },
      });
      if (!cycle) {
        throw new NotFoundException();
      }
      this.validateSurveyEvents(
        cycle,
        startEvent,
        reminderEvent,
        finalReminderEvent,
        endEvent,
      );

      if (!cycle.startEvent) {
        cycle.startEvent = await this.scheduleEvent(
          cycle,
          startEvent,
          SurveyEventType.START,
          entityManager,
        );
      } else {
        await this.scheduledEventsService.update(
          cycle.startEvent.token,
          startEvent,
          entityManager,
        );
      }

      if (!cycle.reminderEvent && reminderEvent) {
        cycle.reminderEvent = await this.scheduleEvent(
          cycle,
          reminderEvent,
          SurveyEventType.REMINDER,
          entityManager,
        );
      } else if (cycle.reminderEvent && reminderEvent) {
        await this.scheduledEventsService.update(
          cycle.reminderEvent.token,
          reminderEvent,
          entityManager,
        );
      } else if (cycle.reminderEvent && !reminderEvent) {
        const reminderEventToken = cycle.reminderEvent.token;
        cycle.reminderEvent = null as any;
        await cyclesRepository.save(cycle);
        await this.scheduledEventsService.delete(
          reminderEventToken,
          cycle.organizationToken,
          entityManager,
        );
      }

      if (!cycle.finalReminderEvent && finalReminderEvent) {
        cycle.finalReminderEvent = await this.scheduleEvent(
          cycle,
          finalReminderEvent,
          SurveyEventType.REMINDER,
          entityManager,
        );
      } else if (cycle.finalReminderEvent && finalReminderEvent) {
        await this.scheduledEventsService.update(
          cycle.finalReminderEvent.token,
          finalReminderEvent,
          entityManager,
        );
      } else if (cycle.finalReminderEvent && !finalReminderEvent) {
        const finalReminderEventToken = cycle.finalReminderEvent.token;
        cycle.finalReminderEvent = null as any;
        await cyclesRepository.save(cycle);
        await this.scheduledEventsService.delete(
          finalReminderEventToken,
          cycle.organizationToken,
          entityManager,
        );
      }

      if (!cycle.endEvent) {
        cycle.endEvent = await this.scheduleEvent(
          cycle,
          endEvent,
          SurveyEventType.END,
          entityManager,
        );
      } else {
        cycle.endEvent = await this.scheduledEventsService.update(
          cycle.endEvent.token,
          endEvent,
          entityManager,
        );
      }

      if (!cycle.startedDate) {
        cycle.anonymous = anonymous;
      }

      if (recurrence !== undefined) {
        cycle.recurrence = recurrence ?? undefined;
      }

      return await cyclesRepository.save(cycle);
    });
  }

  validateSurveyEvents = (
    surveyCycle: SurveyCycle,
    startEvent: ScheduledEventUpdate,
    reminderEvent: ScheduledEventUpdate | null,
    finalReminderEvent: ScheduledEventUpdate | null,
    endEvent: ScheduledEventUpdate,
  ) => {
    if (!surveyCycle.endedDate) {
      const startDate =
        surveyCycle.startedDate ??
        (!startEvent.manual
          ? eventDate(startEvent as IAutoScheduledEvent)
          : null);
      if (startDate) {
        const now = new Date();

        if (!surveyCycle.startedDate && startDate < now) {
          throw new ConflictException({
            displayMessage: `The start can't be scheduled in the past.`,
          });
        }

        if (reminderEvent && !reminderEvent.manual) {
          const scheduledReminderDate = eventDate(
            reminderEvent as IAutoScheduledEvent,
          );

          if (scheduledReminderDate < now) {
            throw new ConflictException({
              displayMessage: `A reminder can't be scheduled in the past.`,
            });
          }

          if (scheduledReminderDate < startDate) {
            throw new ConflictException({
              displayMessage: `A reminder can't be scheduled before the start.`,
            });
          }
        }

        if (finalReminderEvent && !finalReminderEvent.manual) {
          const scheduledReminderDate = eventDate(
            finalReminderEvent as IAutoScheduledEvent,
          );

          if (scheduledReminderDate < now) {
            throw new ConflictException({
              displayMessage: `A reminder can't be scheduled in the past.`,
            });
          }

          if (scheduledReminderDate < startDate) {
            throw new ConflictException({
              displayMessage: `A reminder can't be scheduled before the start.`,
            });
          }
        }

        if (!endEvent.manual) {
          const scheduledEndDate = eventDate(endEvent as IAutoScheduledEvent);

          if (scheduledEndDate < now) {
            throw new ConflictException({
              displayMessage: `The end can't be scheduled in the past.`,
            });
          }

          if (scheduledEndDate < startDate) {
            throw new ConflictException({
              displayMessage: `The end can't be scheduled before the start.`,
            });
          }
        }
      } else {
        if (
          (reminderEvent && !reminderEvent.manual) ||
          (finalReminderEvent && !finalReminderEvent.manual)
        ) {
          throw new ConflictException({
            displayMessage: `A reminder can't be scheduled when the survey hasn't started or been scheduled to start.`,
          });
        }

        if (!endEvent.manual) {
          throw new ConflictException({
            displayMessage: `The end can't be scheduled when the survey hasn't started or been scheduled to start.`,
          });
        }
      }
    }
  };

  async create({
    name,
    anonymous,
    type,
    owner,
    correlationToken,
    recurrence,
  }: {
    name: string;
    anonymous: boolean;
    type: SurveyType;
    owner: IUser;
    correlationToken?: SurveyCycleToken;
    recurrence?: SurveyRecurrence;
  }) {
    const token = SurveyCycle.generateToken();
    if (!name?.trim()) {
      throw new BadRequestException();
    }

    await this.cycles.insert({
      token,
      name: name.trim(),
      type,
      organizationToken: owner.organizationToken,
      ownerToken: owner.token,
      correlationToken: correlationToken ?? token,
      anonymous,
      recurrence,
    });
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
    return (await this.findOne({ where: { token } })) as SurveyCycle;
  }

  async addParticipants(
    surveyCycleToken: SurveyCycleToken,
    userToken: UserToken,
    includeTeam: boolean,
  ) {
    const surveyCycle = await this.cycles.findOne({
      where: {
        token: surveyCycleToken,
      },
      relations: SURVEY_CYCLE_RELATIONS,
    });
    if (!surveyCycle) {
      throw new NotFoundException();
    }

    await this.augmentParticipants([surveyCycle], false);

    const user = await this.usersService.getByToken(userToken);
    if (!user) {
      throw new BadRequestException();
    }

    const existingParticipantMap: Record<UserToken, ISurveyParticipant> = {};
    for (const participant of surveyCycle.participants) {
      existingParticipantMap[participant.userToken] = participant;
    }

    const newParticipants: ISurveyParticipant[] = [];
    if (!existingParticipantMap[user.token]) {
      const participant = await this.createParticipant(user, surveyCycle);
      newParticipants.push(participant);
    }
    if (includeTeam) {
      const members = await this.usersService.getSubOrganizationMembers(
        userToken,
        surveyCycle.organizationToken,
      );
      const memberUsers = await this.usersService.findAllByTokens(
        members.map((member) => member.token),
      );
      for (const newMember of memberUsers) {
        if (!existingParticipantMap[newMember.token]) {
          const participant = await this.createParticipant(
            newMember,
            surveyCycle,
          );
          newParticipants.push(participant);
        }
      }
    }
    if (newParticipants.length > 0) {
      surveyCycle.participants = [
        ...surveyCycle.participants,
        ...newParticipants,
      ];
      await this.cycles.save(surveyCycle);

      // create task immediately if survey has already started
      if (surveyCycle.startedDate) {
        for (const newParticipant of newParticipants) {
          await this.createSurveyTask(surveyCycle, newParticipant);
        }
      }
    }
  }

  async removeParticipant(
    surveyCycleToken: SurveyCycleToken,
    participantToken: SurveyParticipantToken,
  ) {
    const surveyCycle = await this.cycles.findOne({
      where: {
        token: surveyCycleToken,
      },
      relations: {
        participants: true,
      },
    });
    if (!surveyCycle) {
      throw new NotFoundException();
    }

    const removedParticipant = surveyCycle.participants.find(
      (participant) => participant.token === participantToken,
    );
    if (!removedParticipant) {
      throw new BadRequestException();
    }

    await this.participants.remove([removedParticipant]);
  }

  async createParticipant(user: IUser, cycle: SurveyCycle) {
    const participants = await this.createParticipants([user], cycle);
    if (participants.length !== 1) {
      throw new InternalServerErrorException(
        `Failed to create participant: ${user.token} on survey cycle ${cycle.token}`,
      );
    }
    return participants[0];
  }

  async createParticipants(
    users: IUser[],
    cycle: SurveyCycle,
    entityManager?: EntityManager,
  ) {
    const repository = entityManager
      ? entityManager.getRepository(SurveyParticipant)
      : this.participants;
    const partials: Array<DeepPartial<SurveyParticipant>> = users.map(
      (user) => {
        const token = SurveyParticipant.generateToken();
        return {
          token,
          user,
          cycle,
          organizationToken: cycle.organizationToken,
        };
      },
    );
    await repository.insert(partials);
    const participants = await repository.find({
      where: {
        token: In(partials.map((p) => p.token)),
        organizationToken: cycle.organizationToken,
      },
      relations: { user: true },
    });
    if (participants.length !== users.length) {
      this.logger.warn(
        `Failed to create some participants on survey cycle ${cycle.token}`,
      );
    }
    return participants;
  }

  async startCycle(surveyCycleToken: SurveyCycleToken, isManualStart = false) {
    const surveyCycle = await this.getCycleDetails(
      surveyCycleToken,
      true,
      false,
    );
    if (!surveyCycle || !!surveyCycle.startedDate) {
      throw new BadRequestException();
    }

    if (
      !surveyCycle ||
      !!surveyCycle.startedDate ||
      surveyCycle.participants.length === 0 ||
      surveyCycle.questions.length === 0
    ) {
      throw new BadRequestException();
    }

    if (
      surveyCycle.startEvent &&
      !surveyCycle.startEvent.manual &&
      isManualStart
    ) {
      await this.scheduledEventsService.update(surveyCycle.startEvent.token, {
        ...surveyCycle.startEvent,
        manual: true,
      });
    }

    for (const participant of surveyCycle.participants) {
      await this.createSurveyTask(surveyCycle, participant);
    }
    surveyCycle.startedDate = new Date();
    await this.cycles.save(surveyCycle);
    const organization = await this.organizationsService.getByToken(
      surveyCycle.organizationToken,
    );
    await this.slackNotificationsService.sendInternalNotification(
      `Survey started ${surveyCycle.token}, ${internalMetaLinks({
        organization,
      })}`,
    );

    if (!isManualStart && surveyCycle.recurrence && surveyCycle.owner) {
      this.createRecurringCycle(surveyCycle).catch((error) => {
        this.logger.error(
          `Failed to create recurring cycle for ${surveyCycle.token}: ${error}`,
        );
      });
    }
  }

  async createSurveyTask(
    surveyCycle: ISurveyCycle,
    participant: ISurveyParticipant,
  ) {
    const task = await this.tasksService.create({
      organizationToken: surveyCycle.organizationToken,
      type: TaskType.SURVEY,
      assignedToken: participant.userToken,
      surveyCycleToken: surveyCycle.token,
      dueDate: surveyCycle.endEvent
        ? new Date(surveyCycle.endEvent.date)
        : undefined,
    });
    await this.notifySurveyStarted(participant, surveyCycle, task.token);
  }

  async notifySurveyStarted(
    participant: ISurveyParticipant,
    surveyCycle: ISurveyCycle,
    assignedTaskToken: TaskToken,
  ) {
    if (surveyCycle.type === SurveyType.CHECK_IN) {
      return await this.sendNotification({
        recipient: participant.user,
        surveyCycle,
        message1: `It's time to complete your check-in.`,
        buttonText: `Complete Check-in`,
        buttonLink: `${process.env.FLINT_WEB_URL}/surveys/${surveyCycle.token}`,
        type: NotificationType.SURVEY_STARTED,
      });
    } else {
      return await this.sendNotification({
        recipient: participant.user,
        surveyCycle,
        message1: `It's time to complete a survey.`,
        buttonText: `Complete Survey`,
        buttonLink: `${process.env.FLINT_WEB_URL}/surveys/${surveyCycle.token}`,
        type: NotificationType.SURVEY_STARTED,
        slackAction: actionButton(
          ButtonAction.TAKE_SURVEY,
          `Complete Survey`,
          assignedTaskToken,
        ),
      });
    }
  }

  private sendNotification(notification: ISurveyNotificiation) {
    return this.userNotificationsService.send(
      renderSurveyNotification(notification),
    );
  }

  async sendReminderNotifications(surveyCycleToken: SurveyCycleToken) {
    const surveyCycle = await this.getCycleDetails(
      surveyCycleToken,
      true,
      false,
    );
    if (
      !surveyCycle?.startedDate ||
      surveyCycle.participants.length === 0 ||
      surveyCycle.questions.length === 0
    ) {
      throw new BadRequestException();
    }
    const [incompleteTasks] = await this.tasksService.findAndCount({
      where: {
        completedDate: IsNull(),
        type: TaskType.SURVEY,
        surveyCycleToken,
      },
    });

    for (const participant of surveyCycle.participants) {
      const incompleteTask = incompleteTasks.find(
        (task) => task.assignedToken === participant.userToken,
      );
      if (incompleteTask) {
        await this.notifySurveyReminder(
          participant,
          surveyCycle,
          incompleteTask.token,
        );
      }
    }
  }

  private async notifySurveyReminder(
    participant: ISurveyParticipant,
    surveyCycle: ISurveyCycle,
    assignedTaskToken: TaskToken,
  ) {
    return await this.sendNotification({
      recipient: participant.user,
      surveyCycle,
      message1: `Remember to complete ${
        surveyCycle.type === SurveyType.CHECK_IN ? `your` : `this`
      } ${SurveyTypeLabels[surveyCycle.type]}.`,
      buttonText: `Complete ${capitalize(SurveyTypeLabels[surveyCycle.type])}`,
      buttonLink: `${process.env.FLINT_WEB_URL}/surveys/${surveyCycle.token}`,
      type: NotificationType.SURVEY_REMINDER,
      slackAction: actionButton(
        ButtonAction.TAKE_SURVEY,
        `Complete ${capitalize(SurveyTypeLabels[surveyCycle.type])}`,
        assignedTaskToken,
      ),
    });
  }

  async endCycle(surveyCycleToken: SurveyCycleToken, isManualStart = false) {
    const surveyCycle = await this.getCycleDetails(
      surveyCycleToken,
      true,
      false,
    );
    if (!surveyCycle?.startedDate || !!surveyCycle.endedDate) {
      throw new BadRequestException();
    }

    if (surveyCycle.endEvent && !surveyCycle.endEvent.manual && isManualStart) {
      await this.scheduledEventsService.update(surveyCycle.endEvent.token, {
        ...surveyCycle.endEvent,
        manual: true,
      });
    }

    surveyCycle.endedDate = new Date();
    await this.cycles.save(surveyCycle);
    await this.notifySurveyEnded(surveyCycle);
    await this.notifySurveyEndedManagers(surveyCycle);
    await this.tasksService.softDelete({
      surveyCycleToken: surveyCycle.token,
      completedDate: IsNull(),
      declinedDate: IsNull(),
    });
  }

  async notifySurveyEnded(surveyCycle: ISurveyCycle) {
    if (!surveyCycle.owner) {
      return;
    }

    const responseCount = sumBy(surveyCycle.participants, (participant) =>
      participant.submittedDate ? 1 : 0,
    );
    const percent =
      responseCount > 0
        ? Math.round((responseCount / surveyCycle.participants.length) * 100)
        : 0;
    return await this.sendNotification({
      recipient: surveyCycle.owner,
      surveyCycle,
      message1: 'Results are now available.',
      message2: `${responseCount} ${pluralize(
        'individual',
        responseCount,
      )} responded (${percent}%).`,
      buttonText: `View Responses`,
      buttonLink: `${process.env.FLINT_WEB_URL}/admin/surveys/${surveyCycle.token}/responses`,
      type: NotificationType.SURVEY_ENDED,
    });
  }

  async notifySurveyEndedManagers(surveyCycle: ISurveyCycle) {
    if (surveyCycle.type === SurveyType.CHECK_IN) {
      return;
    }
    if (surveyCycle.anonymous) {
      const adminOnlyAnonymousSurveys = await this.featuresService.booleanValue(
        Feature.ADMIN_ONLY_ANONYMOUS_SURVEYS,
        surveyCycle.organizationToken,
      );
      if (adminOnlyAnonymousSurveys) {
        return;
      }
    }

    const teamResponses: Record<UserToken, number> = {};
    const teamParticipants: Record<UserToken, number> = {};
    const managers: Record<UserToken, IUser> = {};
    for (const participant of surveyCycle.participants) {
      const manager = await this.usersService.getPrimaryManagerOf(
        participant.user,
      );
      if (!manager) {
        continue;
      }

      managers[manager.token] = manager;
      if (!teamParticipants[manager.token]) {
        teamParticipants[manager.token] = 0;
      }
      if (!teamResponses[manager.token]) {
        teamResponses[manager.token] = 0;
      }

      teamParticipants[manager.token] = teamParticipants[manager.token] + 1;
      if (participant.submittedDate) {
        teamResponses[manager.token] = teamResponses[manager.token] + 1;
      }
    }

    for (const managerToken of Object.keys(teamResponses)) {
      const manager = managers[managerToken];
      if (teamResponses[manager.token] === 0) {
        continue;
      }

      await this.notifySurveyEndedManager(
        manager,
        teamResponses[manager.token],
        teamParticipants[manager.token],
        surveyCycle,
      );
    }
  }

  async notifySurveyEndedManager(
    manager: IUser,
    responseCount: number,
    teamParticipants: number,
    surveyCycle: ISurveyCycle,
  ) {
    const percent =
      responseCount > 0
        ? Math.round((responseCount / teamParticipants) * 100)
        : 0;
    return await this.sendNotification({
      recipient: manager,
      surveyCycle,
      message1:
        responseCount > 0
          ? 'Results are now available.'
          : `${capitalize(SurveyTypeLabels[surveyCycle.type])} has ended.`,
      message2:
        responseCount > 0
          ? `${responseCount} ${pluralize(
              'member',
              responseCount,
            )} of your team responded (${percent}%). `
          : 'No responses were submitted.',
      buttonText: `View Responses`,
      buttonLink: `${process.env.FLINT_WEB_URL}/surveys/${surveyCycle.token}/summary`,
      type: NotificationType.SURVEY_ENDED_MANAGER,
    });
  }

  async getParticipantDetails(
    surveyCycleToken: SurveyCycleToken,
    userToken: UserToken,
  ) {
    const surveyCycle = await this.findOne({
      where: {
        token: Equal(surveyCycleToken),
      },
      relations: ['questions', 'questions.scale'],
    });
    if (!surveyCycle) {
      throw new NotFoundException();
    }

    const participant = await this.participants.findOne({
      where: {
        userToken: Equal(userToken),
        cycleToken: Equal(surveyCycleToken),
      },
      relations: {
        responses: true,
        user: true,
      },
    });
    if (!participant) {
      throw new NotFoundException();
    }

    return { surveyCycle, participant };
  }

  async mockResponses(
    surveyCycleToken: SurveyCycleToken,
    surveyParticipantToken: SurveyParticipantToken,
  ) {
    const surveyParticipant = await this.participants.findOne({
      where: {
        token: Equal(surveyParticipantToken),
      },
      relations: ['cycle', 'cycle.questions', 'cycle.questions.scale'],
    });
    if (!surveyParticipant) {
      throw new BadRequestException();
    }

    const responses = mockQuestionResponses(surveyParticipant.cycle.questions, {
      surveyParticipantToken,
    });

    return await this.submitResponses(
      surveyCycleToken,
      surveyParticipant.userToken,
      responses,
    );
  }

  async submitResponses(
    surveyCycleToken: SurveyCycleToken,
    userToken: UserToken,
    responses: Array<Partial<IQuestionResponse>>,
    fromSlack?: boolean,
  ) {
    await this.dataSource.transaction(async (transactionalEntityManager) => {
      const particpantRepository =
        transactionalEntityManager.getRepository(SurveyParticipant);
      const surveyParicipant = await particpantRepository.findOne({
        where: {
          cycleToken: surveyCycleToken,
          userToken,
        },
        relations: ['cycle', 'cycle.questions', 'cycle.questions.scale'],
      });
      if (!surveyParicipant) {
        throw new BadRequestException();
      }

      await this.saveResponses(
        surveyParicipant,
        surveyParicipant.cycle.questions,
        responses,
        transactionalEntityManager,
      );
      surveyParicipant.submittedDate = new Date();
      await particpantRepository.save(surveyParicipant);
      const task = await this.tasksService.findOne({
        where: {
          assignedToken: surveyParicipant.userToken,
          surveyCycleToken: surveyParicipant.cycleToken,
        },
      });
      if (task) {
        await this.tasksService.complete(
          task.token,
          transactionalEntityManager,
        );
      }
      await this.eventsService.record(
        createSurveySubmittedEvent(
          surveyParicipant.organizationToken,
          surveyParicipant.userToken,
          surveyParicipant.cycleToken,
          surveyParicipant.token,
          fromSlack ? EventSource.SLACK : EventSource.WEB,
        ),
      );
      if (surveyParicipant.cycle.type === SurveyType.CHECK_IN) {
        await this.activityService.recordActivity({
          type: CheckinActivityEventType.CHECKIN_CREATED,
          participantToken: surveyParicipant.token,
          userToken,
          organizationToken: surveyParicipant.organizationToken,
        });
      }
    });
  }

  private scheduleEvent(
    surveyCycle: ISurveyCycle,
    details: ScheduledEventUpdate,
    eventType: SurveyEventType,
    entityManager?: EntityManager,
  ) {
    return this.scheduledEventsService.insert(
      details,
      ScheduledEventType.SURVEY,
      surveyCycle.organizationToken,
      createSurveyJobPayload(surveyCycle.token, eventType),
      entityManager,
    );
  }

  async runSurveyCycleAgain(surveyCycleToken: SurveyCycleToken, owner: IUser) {
    const existing = await this.getCycleDetails(surveyCycleToken, true, false);
    if (!existing) {
      throw new BadRequestException();
    }

    // Create new cycle with identical configuration.
    const newSurveyCycle = await this.create({
      name: existing.name,
      anonymous: existing.anonymous,
      type: existing.type,
      owner,
      correlationToken: existing.correlationToken ?? existing.token,
    });

    // Add same participants to the cloned cycle.
    await this.createParticipants(
      existing.participants
        .map((p) => p.user)
        .filter((user) => CUSTOMER_USER_ROLES.includes(user.role)),
      newSurveyCycle,
    );

    const newQuestions: IQuestion[] = [];
    const oldToNewMap: Record<QuestionToken, QuestionToken> = {};
    for (const question of existing.questions) {
      const copiedAttributes = omit(question, [
        'createdDate',
        'updatedDate',
        'deletedDate',
        'token',
      ]);
      const newQuestion = await this.questionsService.insert({
        ...copiedAttributes,
        correlationToken: question.correlationToken ?? question.token,
      });
      oldToNewMap[question.token] = newQuestion.token;
      newQuestions.push(newQuestion);
    }

    newSurveyCycle.questions = newQuestions;
    newSurveyCycle.sortedSections = existing.sortedSections.map((token) => {
      if (isQuestionToken(token)) {
        return oldToNewMap[token];
      }
      return token;
    });
    if (existing.startEvent) {
      newSurveyCycle.startEvent = await this.scheduleEvent(
        newSurveyCycle,
        cloneScheduledEvent(existing.startEvent),
        SurveyEventType.START,
      );
    }
    if (existing.reminderEvent) {
      newSurveyCycle.reminderEvent = await this.scheduleEvent(
        newSurveyCycle,
        cloneScheduledEvent(existing.reminderEvent),
        SurveyEventType.REMINDER,
      );
    }
    if (existing.finalReminderEvent) {
      newSurveyCycle.finalReminderEvent = await this.scheduleEvent(
        newSurveyCycle,
        cloneScheduledEvent(existing.finalReminderEvent),
        SurveyEventType.REMINDER,
      );
    }
    if (existing.endEvent) {
      newSurveyCycle.endEvent = await this.scheduleEvent(
        newSurveyCycle,
        cloneScheduledEvent(existing.endEvent),
        SurveyEventType.END,
      );
    }
    await this.cycles.save(newSurveyCycle);

    return newSurveyCycle;
  }

  private async createRecurringCycle(existing: SurveyCycle) {
    const intervalDays =
      existing.recurrence === SurveyRecurrence.BIWEEKLY ? 14 : 7;

    const newSurveyCycle = await this.create({
      name: existing.name,
      anonymous: existing.anonymous,
      type: existing.type,
      owner: existing.owner,
      correlationToken: existing.correlationToken ?? existing.token,
      recurrence: existing.recurrence,
    });

    await this.createParticipants(
      existing.participants
        .map((p) => p.user)
        .filter((user) => CUSTOMER_USER_ROLES.includes(user.role)),
      newSurveyCycle,
    );

    const newQuestions: IQuestion[] = [];
    const oldToNewMap: Record<QuestionToken, QuestionToken> = {};
    for (const question of existing.questions) {
      const copiedAttributes = omit(question, [
        'createdDate',
        'updatedDate',
        'deletedDate',
        'token',
      ]);
      const newQuestion = await this.questionsService.insert({
        ...copiedAttributes,
        correlationToken: question.correlationToken ?? question.token,
      });
      oldToNewMap[question.token] = newQuestion.token;
      newQuestions.push(newQuestion);
    }

    newSurveyCycle.questions = newQuestions;
    newSurveyCycle.sortedSections = existing.sortedSections.map((token) => {
      if (isQuestionToken(token)) {
        return oldToNewMap[token];
      }
      return token;
    });
    if (existing.startEvent) {
      newSurveyCycle.startEvent = await this.scheduleEvent(
        newSurveyCycle,
        cloneScheduledEvent(existing.startEvent, intervalDays),
        SurveyEventType.START,
      );
    }
    if (existing.reminderEvent) {
      newSurveyCycle.reminderEvent = await this.scheduleEvent(
        newSurveyCycle,
        cloneScheduledEvent(existing.reminderEvent, intervalDays),
        SurveyEventType.REMINDER,
      );
    }
    if (existing.finalReminderEvent) {
      newSurveyCycle.finalReminderEvent = await this.scheduleEvent(
        newSurveyCycle,
        cloneScheduledEvent(existing.finalReminderEvent, intervalDays),
        SurveyEventType.REMINDER,
      );
    }
    if (existing.endEvent) {
      newSurveyCycle.endEvent = await this.scheduleEvent(
        newSurveyCycle,
        cloneScheduledEvent(existing.endEvent, intervalDays),
        SurveyEventType.END,
      );
    }
    await this.cycles.save(newSurveyCycle);

    return newSurveyCycle;
  }

  private async saveResponses(
    surveyParicipant: ISurveyParticipant,
    questions: IQuestion[],
    responses: Array<Partial<IQuestionResponse>>,
    transactionalEntityManager: TransactionalEntityManager,
  ) {
    const newResponses: IQuestionResponse[] = [];
    for (const question of questions) {
      const response = responses.find(
        (r) => r.questionToken === question.token,
      );
      if (response) {
        const newResponse = await this.saveResponse(
          surveyParicipant,
          question,
          response,
          transactionalEntityManager,
        );
        if (!newResponse) {
          throw new InternalServerErrorException();
        }

        newResponses.push(newResponse);
      } else {
        await this.removeQuestionResponse(
          surveyParicipant.token,
          question.token,
          transactionalEntityManager,
        );
      }
    }

    return newResponses;
  }

  private async saveResponse(
    surveyParicipant: ISurveyParticipant,
    question: IQuestion,
    response: Partial<IQuestionResponse>,
    transactionalEntityManager: TransactionalEntityManager,
  ): Promise<IQuestionResponse | null> {
    const responseRepository =
      transactionalEntityManager.getRepository(QuestionResponse);
    const existing = await responseRepository.findOne({
      where: {
        organizationToken: surveyParicipant.organizationToken,
        surveyParticipantToken: surveyParicipant.token,
        questionToken: response.questionToken,
      },
    });

    if (existing) {
      if (
        question.type === QuestionType.RATING ||
        question.type === QuestionType.MULTIPLE_CHOICE
      ) {
        existing.rating = response.rating;
      } else {
        existing.text = response.text || undefined;
      }

      await responseRepository.save(existing);

      return existing;
    }

    const token = QuestionResponse.generateToken();
    await responseRepository.insert({
      ...response,
      token,
      organizationToken: surveyParicipant.organizationToken,
      surveyParticipantToken: surveyParicipant.token,
    });
    return await responseRepository.findOneBy({ token });
  }

  private async removeQuestionResponse(
    surveyParticipantToken: SurveyParticipantToken,
    questionToken: QuestionToken,
    transactionalEntityManager: TransactionalEntityManager,
  ) {
    const repository =
      transactionalEntityManager.getRepository(QuestionResponse);
    await repository.createQueryBuilder().softDelete().where({
      surveyParticipantToken,
      questionToken,
    });
  }

  async getSummary(surveyCycleToken: SurveyCycleToken) {
    const surveyCycle = await this.getCycleDetails(surveyCycleToken);
    if (!surveyCycle) {
      throw new NotFoundException();
    }

    const summaries = this.createQuestionSummaries(surveyCycle);
    const totalParticipants = surveyCycle.participants.length;
    if (surveyCycle.anonymous) {
      surveyCycle.participants = [];
    }

    const surveyCycleDate = surveyCycle.startedDate
      ? endOfDay(new Date(surveyCycle.startedDate))
      : new Date();
    const averageRatingTrendMap = await this.getAverageRatingTrendMaps(
      surveyCycle.correlationToken ?? surveyCycle.token,
      surveyCycleDate,
    );

    return { surveyCycle, summaries, totalParticipants, averageRatingTrendMap };
  }

  private createQuestionSummaries(surveyCycle: ISurveyCycle) {
    const summaries = {};
    const allResponsesByQuestion = groupBy(
      surveyCycle.participants.flatMap((participant) => participant.responses),
      'questionToken',
    );
    const hasResponses = surveyCycle.participants.some(
      (participant) =>
        participant.responses && participant.responses.length > 0,
    );
    if (hasResponses) {
      for (const question of surveyCycle?.questions) {
        const questionResponses = allResponsesByQuestion[question.token];
        if (question.type === QuestionType.OPEN_ENDED) {
          const responses: IQuestionResponse[] = (questionResponses?.filter(
            (r) => !!r?.text,
          ) ?? []) as any;
          if (surveyCycle.anonymous) {
            for (const response of responses) {
              response.surveyParticipantToken = 'sp_42';
            }
          }

          summaries[question.token] = responses;
        } else if (
          question.type === QuestionType.RATING ||
          question.type === QuestionType.MULTIPLE_CHOICE
        ) {
          summaries[question.token] = questionResponses
            ? countBy(
                questionResponses.filter((r) => r?.rating !== null),
                'rating',
              )
            : {};
        }
      }
    }
    return summaries;
  }

  async addQuestion(
    surveyCycleToken: SurveyCycleToken,
    questionAttributes: Partial<IQuestion>,
    correlationToken?: QuestionToken,
  ) {
    const surveyCycle = await this.findOne({
      where: { token: Equal(surveyCycleToken) },
      relations: {
        questions: true,
      },
    });
    if (!surveyCycle) {
      throw new BadRequestException();
    }

    const position = surveyCycle.questions ? surveyCycle.questions.length : 0;

    const question = await this.questionsService.insert({
      ...questionAttributes,
      position,
      organizationToken: surveyCycle.organizationToken,
      correlationToken,
    });
    if (!surveyCycle.questions) {
      surveyCycle.questions = [question];
    } else {
      surveyCycle.questions.push(question);
    }
    surveyCycle.sortedSections.push(question.token);
    await this.cycles.save(surveyCycle);
    return question;
  }

  async cloneQuestion(
    surveyCycleToken: SurveyCycleToken,
    questionToken: QuestionToken,
  ) {
    const surveyCycle = await this.findOne({
      where: { token: Equal(surveyCycleToken) },
      relations: {
        questions: true,
      },
    });
    const question = await this.questionsService.getByToken(questionToken);
    if (
      !surveyCycle ||
      !question ||
      !surveyCycle.questions ||
      surveyCycle.questions.length === 0
    ) {
      throw new BadRequestException();
    }

    if (!surveyCycle.questions.find((q) => q.token === question.token)) {
      throw new BadRequestException('Question does not exist on this survey');
    }

    const questionAttributes = omit(question, [
      'token',
      'correlationToken',
      'createdDate',
      'updatedDate',
      'position',
    ]);
    const clonedQuestion = await this.questionsService.insert({
      ...questionAttributes,
      organizationToken: surveyCycle.organizationToken,
    });

    return await this.dataSource.transaction(async (entityManager) => {
      surveyCycle.questions.push(clonedQuestion);
      for (let i = 0; i < surveyCycle.questions.length; i++) {
        surveyCycle.questions[i].position = i;
      }

      const insertPosition = surveyCycle.sortedSections.findIndex(
        (token) => token === questionToken,
      );
      surveyCycle.sortedSections = [
        ...surveyCycle.sortedSections.slice(0, insertPosition + 1),
        clonedQuestion.token,
        ...surveyCycle.sortedSections.slice(insertPosition + 1),
      ];

      await entityManager.getRepository(Question).save(surveyCycle.questions);
      await entityManager.getRepository(SurveyCycle).save(surveyCycle);
      return question;
    });
  }

  async deleteSurveyQuestion(
    surveyCycleToken: SurveyCycleToken,
    organizationToken: OrganizationToken,
    questionToken: QuestionToken,
  ) {
    await this.dataSource.transaction(async (entityManager) => {
      const cycleRepository = entityManager.getRepository(SurveyCycle);

      await this.questionsService.delete(questionToken, entityManager);

      const survey = await cycleRepository.findOne({
        where: {
          token: surveyCycleToken,
          organizationToken,
        },
      });
      if (!survey) {
        throw new NotFoundException();
      }
      survey.sortedSections = survey.sortedSections.filter(
        (token) => token !== questionToken,
      );
      await cycleRepository.save(survey);
    });
  }

  async addSurveySection(
    surveyCycleToken: SurveyCycleToken,
    surveySection: SurveySectionType,
  ) {
    await this.dataSource.transaction(async (em) => {
      const surveyRepository = em.getRepository(SurveyCycle);

      const surveyCycle = await surveyRepository.findOne({
        where: { token: Equal(surveyCycleToken) },
        relations: {
          questions: true,
        },
      });
      if (!surveyCycle) {
        throw new BadRequestException();
      }

      if (surveySection === SurveySectionType.ONE_ON_ONE_PREPAREDNESS) {
        surveyCycle.sortedSections.push(
          SurveySectionType.ONE_ON_ONE_PREPAREDNESS,
        );
      } else {
        throw new BadRequestException();
      }

      await surveyRepository.save(surveyCycle);
    });
  }

  async sortSurveyQuestions(
    surveyCycleToken: SurveyCycleToken,
    organizationToken: OrganizationToken,
    questionPositions: Record<QuestionToken, number>,
  ) {
    await this.dataSource.transaction(async (entityManager) => {
      await this.questionsService.sortQuestions(
        questionPositions,
        organizationToken,
        entityManager,
      );
      const cycleRepository = entityManager.getRepository(SurveyCycle);
      const survey = await cycleRepository.findOne({
        where: {
          token: surveyCycleToken,
          organizationToken,
        },
        relations: {
          questions: true,
        },
      });
      if (!survey) {
        throw new NotFoundException();
      }
      survey.sortedSections = survey.questions
        .map((q) => q.token)
        .sort((q1, q2) => {
          return questionPositions[q1] - questionPositions[q2];
        });
      await cycleRepository.save(survey);
    });
  }

  async deleteSurveySection(
    surveyCycleToken: SurveyCycleToken,
    organizationToken: OrganizationToken,
    surveySectionType: SurveySectionType,
  ) {
    return await this.dataSource.transaction(async (entityManager) => {
      const cycleRepository = entityManager.getRepository(SurveyCycle);
      const survey = await cycleRepository.findOne({
        where: {
          token: surveyCycleToken,
          organizationToken,
        },
      });
      if (!survey) {
        throw new NotFoundException();
      }
      survey.sortedSections = survey.sortedSections.filter(
        (section) => section !== surveySectionType,
      );
      await cycleRepository.save(survey);
    });
  }

  async sortSurveySections(
    surveyCycleToken: SurveyCycleToken,
    organizationToken: OrganizationToken,
    sortedSections: ISurveyCycle['sortedSections'],
  ) {
    await this.dataSource.transaction(async (entityManager) => {
      const cycleRepository = entityManager.getRepository(SurveyCycle);
      const survey = await cycleRepository.findOne({
        where: {
          token: surveyCycleToken,
          organizationToken,
        },
        relations: {
          questions: true,
        },
      });
      if (!survey) {
        throw new NotFoundException();
      }
      const existingSections = new Set([
        ...survey.questions.map((q) => q.token),
        SurveySectionType.ONE_ON_ONE_PREPAREDNESS,
      ]);

      if (sortedSections.some((section) => !existingSections.has(section))) {
        throw new BadRequestException();
      }

      survey.sortedSections = sortedSections;
      await cycleRepository.save(survey);
    });
  }

  async generateSurveyExport(
    surveyCycleToken: SurveyCycleToken,
    organizationToken: OrganizationToken,
    surveyExportType: SurveyExportType,
    byTeam?: boolean,
  ) {
    return await this.dataSource.transaction(async (entityManager) => {
      const cycleRepository = entityManager.getRepository(SurveyCycle);
      const survey = await cycleRepository.findOne({
        where: {
          token: surveyCycleToken,
          organizationToken,
        },
        relations: ['participants', 'questions', 'questions.scale'],
      });
      if (!survey) {
        throw new NotFoundException();
      }
      if (
        surveyExportType === SurveyExportType.INDIVIDUAL &&
        survey.anonymous
      ) {
        throw new BadRequestException();
      }
      if (surveyExportType !== SurveyExportType.ENGAGEMENT && byTeam) {
        throw new BadRequestException();
      }

      await this.augmentParticipants([survey], true, entityManager);

      const csvContents = await this.generateExport(
        survey,
        surveyExportType,
        byTeam,
      );
      return {
        name: survey.name,
        contents: csvContents,
      };
    });
  }

  async generateExport(
    survey: SurveyCycle,
    surveyExportType: SurveyExportType,
    byTeam?: boolean,
  ) {
    switch (surveyExportType) {
      case SurveyExportType.RATINGS:
        return generateExportRatingsCsv(
          await this.exportSurveyRatingResponses(survey),
        );
      case SurveyExportType.QUALITATIVE:
        return generateExportQualitativeCsv(
          await this.exportSurveyQualitativeResponses(survey),
        );
      case SurveyExportType.INDIVIDUAL:
        return generateExportIndividualCsv(
          await this.exportSurveyIndividualResponses(survey),
        );
      case SurveyExportType.TRENDS:
        return generateExportTrendsCsv(await this.exportSurveyTrends(survey));
      case SurveyExportType.ENGAGEMENT: {
        const minimumSubmissionCountForTextResponses =
          await this.featuresService.numberValue(
            Feature.ENGAGEMENT_RESULTS_MINIMUM_TEXT_RESPONSE_COUNT,
            survey.organizationToken,
          );
        return generateExportEngagementXlsx(
          await this.exportSurveyEngagementResultSets(survey, byTeam),
          survey,
          minimumSubmissionCountForTextResponses,
        );
      }
      default:
        exhaustiveCheck(surveyExportType);
        throw new BadRequestException();
    }
  }

  async exportSurveyRatingResponses(cycle: SurveyCycle) {
    type QuestionResponses = Record<QuestionToken, number[]>;
    const questionResponses: QuestionResponses = {};
    for (const participant of cycle.participants) {
      const responses = participant.responses ?? [];
      for (const response of responses) {
        if (
          response.rating === undefined ||
          response.questionToken === undefined
        ) {
          continue;
        }

        if (!questionResponses[response.questionToken]) {
          questionResponses[response.questionToken] = [];
        }

        questionResponses[response.questionToken].push(response.rating as any);
      }
    }

    const questionMap = mapByToken(cycle.questions);
    return cycle.sortedSections.flatMap((questionToken, index) => {
      if (isSurveySectionType(questionToken)) {
        return [];
      }
      const question = questionMap.get(questionToken);
      const responses = questionResponses[questionToken];
      if (!question || !responses) {
        return [];
      }
      if (question.type !== QuestionType.RATING) {
        return [];
      }

      const average =
        responses.length === 0
          ? ''
          : responses.reduce((acc, num) => acc + num, 0) / responses.length;

      const responseRow: IExportRatingResponseRow = {
        questionNum: index + 1,
        questionText: question !== undefined ? question.text : '',
        responseCountTotal: responses.length,
        responseCount1: responses.filter((rating) => rating === 1).length,
        responseCount2: responses.filter((rating) => rating === 2).length,
        responseCount3: responses.filter((rating) => rating === 3).length,
        responseCount4: responses.filter((rating) => rating === 4).length,
        responseCount5: responses.filter((rating) => rating === 5).length,
        responseAverage: average,
      };
      return responseRow;
    });
  }

  async exportSurveyQualitativeResponses(cycle: SurveyCycle) {
    type QuestionResponses = Record<QuestionToken, string[]>;
    const questionResponses: QuestionResponses = {};
    for (const participant of cycle.participants) {
      const responses = participant.responses ?? [];
      for (const response of responses) {
        if (
          response.text === undefined ||
          response.questionToken === undefined
        ) {
          continue;
        }

        if (!questionResponses[response.questionToken]) {
          questionResponses[response.questionToken] = [];
        }

        questionResponses[response.questionToken].push(response.text as any);
      }
    }

    const questionMap = mapByToken(cycle.questions);
    return cycle.sortedSections.flatMap((questionToken, index) => {
      if (isSurveySectionType(questionToken)) {
        return [];
      }
      const question = questionMap.get(questionToken);
      const responses = questionResponses[questionToken];
      if (!question || !responses) {
        return [];
      }
      if (question.type !== QuestionType.OPEN_ENDED) {
        return [];
      }

      return responses.map((response) => {
        return {
          questionNum: index + 1,
          questionText: question.text ?? '',
          responseText: response,
        };
      });
    });
  }

  async exportSurveyIndividualResponses(cycle: SurveyCycle) {
    const questionMap = mapByToken(cycle.questions);

    return cycle.participants.flatMap((participant) => {
      type QuestionResponses = Record<QuestionToken, IQuestionResponse>;
      const questionResponses: QuestionResponses = {};
      const responses = participant.responses ?? [];

      for (const response of responses) {
        if (response.questionToken === undefined) {
          continue;
        }
        questionResponses[response.questionToken] = response;
      }

      return cycle.sortedSections.flatMap((questionToken, index) => {
        if (isSurveySectionType(questionToken)) {
          return [];
        }
        const question = questionMap.get(questionToken);
        const response = questionResponses[questionToken];
        if (!question || !response) {
          return [];
        }

        return {
          participant: participant.user.name,
          questionNum: index + 1,
          questionText: question !== undefined ? question.text : '',
          responseRating: response.rating !== undefined ? response.rating : '',
          responseText: this.toResponseText(question, response),
        };
      });
    });
  }

  async exportSurveyTrends(cycle: SurveyCycle) {
    if (!cycle.correlationToken) {
      return [];
    }
    const averageRatingTrendMap = await this.getAverageRatingTrendMaps(
      cycle.correlationToken,
      cycle.startedDate,
      undefined,
      true,
    );

    const questionMap = mapByToken(cycle.questions);
    return cycle.sortedSections.flatMap((questionToken) => {
      if (isSurveySectionType(questionToken)) {
        return [];
      }
      const question = questionMap.get(questionToken);
      if (!question) {
        return [];
      }
      const questionCorrelationToken =
        question.correlationToken ?? question.token;
      const ratingTrend = averageRatingTrendMap[questionCorrelationToken];
      if (!ratingTrend) {
        return [];
      }
      if (question.type !== QuestionType.RATING) {
        return [];
      }
      const rows = ratingTrend.reverse().flatMap((ratingTrendItem) => {
        const row: IExportTrendRow = {
          surveyDate: ratingTrendItem.date,
          averageRating: ratingTrendItem.rating
            ? ratingTrendItem.rating.toFixed(3)
            : '',
          responseCount: ratingTrendItem.responseCount ?? '',
          participantCount: ratingTrendItem.participantCount ?? '',
        };
        return row;
      });

      return {
        questionText: question !== undefined ? question.text : '',
        rows,
      };
    });
  }

  async exportSurveyEngagementResultSets(
    cycle: SurveyCycle,
    byTeam?: boolean,
  ): Promise<IEngagementSummary[]> {
    const minimumSubmissionCount = await this.featuresService.numberValue(
      Feature.ENGAGEMENT_RESULTS_MINIMUM_SUBMISSION_COUNT,
      cycle.organizationToken,
    );

    const userMap = await this.usersService.getUserMap(cycle.organizationToken);

    const participantAccumulator: Record<UserToken, ISurveyParticipant[]> = {};
    const submissionAccumulator: Record<UserToken, number> = {};
    const managersToInclude: Record<UserToken, IOrganizationMember> = {};
    for (const participant of cycle.participants) {
      this.accumulateParticipant(
        participant,
        participant.userToken,
        minimumSubmissionCount,
        userMap,
        participantAccumulator,
        submissionAccumulator,
        managersToInclude,
        new Set<UserToken>(),
      );
    }

    const summaries: IEngagementSummary[] = [];
    summaries.push(
      await this.exportSurveyEngagementResults(cycle, cycle.participants),
    );
    const sortedManagers = sortBy(Object.values(managersToInclude), 'name');
    for (const manager of sortedManagers) {
      // If this manager has all participants under them, then add themselves to their
      // results so that you can't deduce their personal results via the diff of their
      // team results and the results for All Participants.
      if (
        participantAccumulator[manager.token].length ===
        cycle.participants.length - 1
      ) {
        const participant = cycle.participants.find(
          (participant) => participant.userToken === manager.token,
        );
        if (participant) {
          participantAccumulator[manager.token].push(participant);
        }
      }

      summaries.push(
        await this.exportSurveyEngagementResults(
          cycle,
          participantAccumulator[manager.token],
          manager.name,
        ),
      );
    }
    return summaries;
  }

  accumulateParticipant(
    participant: ISurveyParticipant,
    userToken: UserToken,
    minimumSubmissionCount: number,
    userMap: Record<UserToken, IOrganizationMember>,
    participantAccumulator: Record<UserToken, ISurveyParticipant[]>,
    submissionAccumulator: Record<UserToken, number>,
    managersToInclude: Record<UserToken, IOrganizationMember>,
    visitedManagers: Set<UserToken>,
  ) {
    const user = userMap[userToken];
    if (!user) {
      // If the user has been removed from the organization, skip them.
      return;
    }
    for (const managerToken of user.managerTokens ?? []) {
      if (visitedManagers.has(managerToken)) {
        // Prevent infinite recursion if there are loops in the manager hierarchy.
        continue;
      }
      visitedManagers.add(managerToken);
      if (!participantAccumulator[managerToken]) {
        participantAccumulator[managerToken] = [];
      }
      participantAccumulator[managerToken].push(participant);
      if (participant.responses && participant.responses.length > 0) {
        if (!submissionAccumulator[managerToken]) {
          submissionAccumulator[managerToken] = 0;
        }
        submissionAccumulator[managerToken]++;
        if (submissionAccumulator[managerToken] >= minimumSubmissionCount) {
          managersToInclude[managerToken] = userMap[managerToken];
        }
      }
      // Also accumulate this participant to their manager's manager recursively.
      this.accumulateParticipant(
        participant,
        managerToken,
        minimumSubmissionCount,
        userMap,
        participantAccumulator,
        submissionAccumulator,
        managersToInclude,
        visitedManagers,
      );
    }
  }

  async exportSurveyEngagementResults(
    cycle: SurveyCycle,
    participants: ISurveyParticipant[],
    managerName?: string,
  ): Promise<IEngagementSummary> {
    type QuestionResponses = Record<QuestionToken, number[]>;
    type QuestionTextResponses = Record<QuestionToken, string[]>;
    const questionResponses: QuestionResponses = {};
    const questionTextResponses: QuestionTextResponses = {};
    let submissionCount = 0;
    for (const participant of participants) {
      const responses = participant.responses ?? [];
      if (responses.length > 0) {
        submissionCount++;
      }
      for (const response of responses) {
        if (response.questionToken === undefined) {
          continue;
        }

        if (response.rating !== undefined) {
          if (!questionResponses[response.questionToken]) {
            questionResponses[response.questionToken] = [];
          }
          questionResponses[response.questionToken].push(
            response.rating as any,
          );
        }

        if (
          response.text !== undefined &&
          response.text !== null &&
          response.text.trim() !== ''
        ) {
          if (!questionTextResponses[response.questionToken]) {
            questionTextResponses[response.questionToken] = [];
          }
          questionTextResponses[response.questionToken].push(response.text);
        }
      }
    }

    const questionMap = mapByToken(cycle.questions);
    const questionSummaries = cycle.sortedSections.flatMap((questionToken) => {
      if (isSurveySectionType(questionToken)) {
        return [];
      }
      const question = questionMap.get(questionToken);
      if (!question) {
        return [];
      }

      const responses = questionResponses[questionToken];
      const textResponses = questionTextResponses[questionToken];

      // For RATING questions, create a summary with percentages
      if (question.type === QuestionType.RATING && responses) {
        const scaleSize = question.scale.length;
        const midpoint =
          (question.scale[0].value + question.scale[scaleSize - 1].value) / 2;
        let percentFavorable = Math.round(
          (responses.reduce((acc, num) => acc + (num < midpoint ? 1 : 0), 0) *
            100) /
            responses.length,
        );
        const percentNeutral = Math.round(
          (responses.reduce((acc, num) => acc + (num === midpoint ? 1 : 0), 0) *
            100) /
            responses.length,
        );
        let percentUnfavorable = Math.round(
          (responses.reduce((acc, num) => acc + (num > midpoint ? 1 : 0), 0) *
            100) /
            responses.length,
        );

        // If this question is configured for high values to be considered favorable,
        // swap the favorable and unfavorable percentages.
        if (
          question.favorabilityDirection === FavorabilityDirection.DESCENDING
        ) {
          const temp = percentFavorable;
          percentFavorable = percentUnfavorable;
          percentUnfavorable = temp;
        }

        const summary: IEngagementQuestionSummary = {
          questionText: question.text,
          totalSubmissions: responses.length,
          percentFavorable,
          percentNeutral,
          percentUnfavorable,
          textResponses,
        };
        return summary;
      }

      // For OPEN_ENDED questions, create a summary with only text responses
      if (question.type === QuestionType.OPEN_ENDED && textResponses) {
        const summary: IEngagementQuestionSummary = {
          questionText: question.text,
          totalSubmissions: textResponses.length,
          textResponses,
        };
        return summary;
      }

      return [];
    });

    const participantSummary: IEngagementParticipantSummary = {
      totalSubmissions: submissionCount,
      totalParticipants: participants.length,
      percentParticipation: Math.round(
        (100 * submissionCount) / participants.length,
      ),
    };

    const engagementSummary: IEngagementSummary = {
      participantSummary,
      questionSummaries,
      managerName,
    };
    return engagementSummary;
  }

  toResponseText = (question: IQuestion, response: IQuestionResponse) => {
    switch (question.type) {
      case QuestionType.OPEN_ENDED /* IOpenEndedQuestion */:
        return response.text;
      case QuestionType.RATING /* IRatingQuestion */:
      case QuestionType.MULTIPLE_CHOICE /* IMultipleChoiceQuestion */:
        return response.rating ? question.scale[response.rating - 1].label : '';
      case QuestionType.RANK /* IRankQuestion */:
      case QuestionType.LABEL:
      default:
        throw new BadRequestException();
    }
  };
}

const createSurveyJobPayload = (
  surveyCycleToken: SurveyCycleToken,
  eventType: SurveyEventType,
) => JSON.stringify({ surveyCycleToken, eventType });

interface ISurveyNotificiation {
  recipient: IUser;
  surveyCycle: ISurveyCycle;
  type: NotificationType;
  message1: string;
  message2?: string;
  buttonText: string;
  buttonLink: string;
  slackAction?: Button;
}

const renderSurveyNotification = ({
  recipient,
  surveyCycle,
  type,
  message1,
  message2,
  buttonText,
  buttonLink,
  slackAction,
}: ISurveyNotificiation): IUserNotification => {
  const email: IEmailTemplateParams = {
    subject: message1,
    message: `${message1}<br>${message2 ?? ''}`,
    buttonText,
    buttonLink,
    title: surveyCycle.name,
    summary: `${surveyCycle.name}: ${message1} ${message2 ?? ''}`,
  };
  const slack = new BlockBuilder()
    .mrkdwn(' ')
    .mrkdwn(`*${surveyCycle.name}*\n${message1}\n${message2 ?? ''}`)
    .actions(
      slackAction
        ? [slackAction, linkButton(buttonLink)]
        : [linkButton(buttonLink, buttonText, 'primary')],
    )
    .getBlocks();

  return {
    recipient,
    slack,
    email,
    type,
  };
};

const summarizeSurveyCycle = (cycle: ISurveyCycle): ISurveySummaryRow => {
  return {
    numParticipants: cycle.participants.length,
    numQuestions: cycle.questions.length,
    numSubmitted: sumBy(cycle.participants, (participant) =>
      participant.submittedDate ? 1 : 0,
    ),
    token: cycle.token,
    name: cycle.name,
    startedDate: cycle.startedDate,
    endedDate: cycle.endedDate,
    owner: cycle.owner,
  };
};
