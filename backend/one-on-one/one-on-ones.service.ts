import { ActivityService } from '@backend/activity/activity.service';
import {
  OneOnOneActivityEventType,
  RecordActivityEvent,
} from '@backend/activity/activity_event.entity';
import { CommentsService } from '@backend/comments/comments.service';
import { TransactionalEntityManager } from '@backend/common/typeorm';
import { DeactivationService } from '@backend/deactivation/deactivation.service';
import { FeaturesService } from '@backend/features/features.service';
import { ImpactsService } from '@backend/impacts/impacts.service';
import {
  OneOnOneEventJobData,
  OneOnOneEventType,
} from '@backend/job_queues/OneOnOneEventScheduler';
import { UpdateAlignmentIndicatorScheduler } from '@backend/job_queues/UpdateAlignmentIndicatorScheduler';
import { OrganizationsService } from '@backend/organizations/organizations.service';
import { ScheduledEventsService } from '@backend/scheduled_events/scheduled_events.service';
import { BlockBuilder, linkButton } from '@backend/slack/blocks';
import {
  IUserNotificationContent,
  UserNotificationsService,
} from '@backend/user-notifications/user-notifications.service';
import { UsersService } from '@backend/users/users.service';
import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Feature } from '@shared/features';
import { IGoal } from '@shared/goals';
import { IImpact } from '@shared/impacts';
import { mapByToken } from '@shared/mapByToken';
import { nextOneOnOneDate } from '@shared/nextOneOnOneDate';
import { NotificationType } from '@shared/notitifications';
import {
  ActionItemToken,
  AgendaItemToken,
  IActionItem,
  IAgendaItem,
  IOneOnOne,
  IOneOnOneDetails,
  IOneOnOneMetrics,
  IOneOnOneRelationship,
  OneOnOneRelationshipToken,
  OneOnOneToken,
  ScheduleType,
} from '@shared/one-on-one';
import { possessive } from '@shared/possessive';
import { ScheduledEventType } from '@shared/scheduled_event';
import { SupportedTimezone } from '@shared/timezones';
import {
  IOrganization,
  IOrganizationMember,
  IUser,
  OrganizationToken,
  UserToken,
} from '@shared/types';
import { hasManager, isManagerOf, primaryManagerTokenOf } from '@shared/users';
import { WebSocketEventType } from '@shared/webSocketEvents';
import { parseJSON } from 'date-fns';
import { assign, groupBy } from 'lodash';
import {
  ArrayContains,
  DataSource,
  EntityManager,
  Equal,
  FindManyOptions,
  In,
  IsNull,
  MoreThanOrEqual,
  Not,
  Repository,
} from 'typeorm';

import { ActionItem } from './action-item.entity';
import { AgendaItem } from './agenda-item.entity';
import {
  normalizeAgendaItems,
  sortedActionItems,
  sortedAgendaItems,
  toOneOnOneDetails,
} from './common';
import { OneOnOneRelationship } from './one-on-one-relationship.entity';
import { OneOnOne } from './one-on-one.entity';
import { WebSocketEventsGateway } from './websocket-events.gateway';

const DEFAULT_RELATIONS = [
  'agenda',
  'agenda.createdBy',
  'agenda.completedBy',
  'agenda.journalEntries',
  'agenda.goals',
  'actionItems',
  'actionItems.createdBy',
  'actionItems.completedBy',
  'actionItems.assignedTo',
  'ownerUser',
  'counterpartUser',
  'relationship',
];

interface IAgendaItemUpdate {
  text?: string;
  completedDate?: IAgendaItem['completedDate'];
  completedByToken?: IAgendaItem['completedByToken'];
}

interface IActionItemUpdate {
  text?: string;
  completedDate?: IActionItem['completedDate'];
  completedByToken?: IActionItem['completedByToken'];
  assignedToToken?: IActionItem['assignedToToken'];
}

type OneOnOneActivityEvent = Pick<
  RecordActivityEvent,
  | 'userToken'
  | 'organizationToken'
  | 'relationshipToken'
  | 'type'
  | 'agendaItemToken'
  | 'actionItemToken'
>;

@Injectable()
export class OneOnOnesService {
  private readonly logger = new Logger(OneOnOnesService.name);

  constructor(
    private readonly commentsService: CommentsService,
    @InjectRepository(OneOnOneRelationship)
    private readonly relationships: Repository<OneOnOneRelationship>,
    @InjectRepository(OneOnOne)
    private readonly oneOnOnes: Repository<OneOnOne>,
    @InjectRepository(AgendaItem)
    private readonly agendaItems: Repository<AgendaItem>,
    @InjectRepository(ActionItem)
    private readonly actionItems: Repository<ActionItem>,
    private readonly dataSource: DataSource,
    @Inject(forwardRef(() => ImpactsService))
    private readonly impactsService: ImpactsService,
    private readonly usersService: UsersService,
    private readonly webSocketEvents: WebSocketEventsGateway,
    private readonly scheduledEventsService: ScheduledEventsService,
    private readonly organizationsService: OrganizationsService,
    private readonly updateAlignmentIndicatorScheduler: UpdateAlignmentIndicatorScheduler,
    private readonly userNotificationsService: UserNotificationsService,
    private readonly featuresService: FeaturesService,
    private readonly activityService: ActivityService,
    private readonly deactivationService: DeactivationService,
  ) {}

  onModuleInit() {
    this.deactivationService.addDeactivator(
      async (userToken, organizationToken, entityManager) => {
        this.logger.log(`Archiving all 1-on-1s for user ${userToken}`);
        const relationships = await this.findRelationships(
          userToken,
          false,
          entityManager,
        );
        for (const relationship of relationships) {
          await this.archiveRelationship(
            relationship.token,
            organizationToken,
            true,
            entityManager,
          );
        }
      },
    );
  }

  async managerOneOnOne(
    currentUser: IOrganizationMember,
  ): Promise<IOneOnOneDetails | null> {
    const managerToken = primaryManagerTokenOf(currentUser);
    if (!managerToken) {
      return null;
    }
    return await this.getLatestOrCreate(currentUser, managerToken);
  }

  async currentItems(
    currentUser: IOrganizationMember,
    otherUserToken: UserToken,
  ) {
    const relationship = await this.getOrCreateRelationship(
      currentUser.token,
      otherUserToken,
      currentUser.organizationToken,
    );

    const oneOnOne = await this.oneOnOnes.findOne({
      where: {
        relationshipToken: relationship.token,
        endedDate: IsNull(),
      },
      relations: DEFAULT_RELATIONS,
      order: {
        createdDate: 'DESC',
      },
    });

    if (!oneOnOne) {
      return {
        actionItems: [],
        agendaItems: [],
      };
    }

    return {
      actionItems: sortedActionItems(oneOnOne),
      agendaItems: sortedAgendaItems(oneOnOne),
    };
  }

  async getUserMetrics(
    userTokens: UserToken[],
    organizationToken: OrganizationToken,
  ): Promise<Record<UserToken, IOneOnOneMetrics>> {
    const ownerSide = await this.relationships
      .createQueryBuilder('relationship')
      .leftJoin('relationship.ownerUser', 'owner')
      .andWhere('"owner"."managerTokens" IS NOT NULL')
      .andWhere('array_length("owner"."managerTokens", 1) > 0')
      .andWhere(
        '"relationship"."counterpartUserToken" = "owner"."managerTokens"[1]',
      )
      .andWhere({ ownerUserToken: In(userTokens) })
      .getMany();

    const counterpartSide = await this.relationships
      .createQueryBuilder('relationship')
      .leftJoin('relationship.counterpartUser', 'counterpart')
      .andWhere('"counterpart"."managerTokens" IS NOT NULL')
      .andWhere('array_length("counterpart"."managerTokens", 1) > 0')
      .andWhere(
        '"relationship"."ownerUserToken" = "counterpart"."managerTokens"[1]',
      )
      .andWhere({ counterpartUserToken: In(userTokens) })
      .getMany();

    // UserToken to OneOnOneRelationship with their manager.
    const relationshipByUser = new Map<UserToken, OneOnOneRelationship>();
    for (const relationship of ownerSide) {
      relationshipByUser.set(relationship.ownerUserToken, relationship);
    }
    for (const relationship of counterpartSide) {
      relationshipByUser.set(relationship.counterpartUserToken, relationship);
    }

    const rawCompletedCounts = await this.oneOnOnes
      .createQueryBuilder('oneonone')
      .select('oneonone.relationshipToken', 'relationshipToken')
      .addSelect('COUNT(*)', 'count')
      .where({
        endedDate: Not(IsNull()),
        organizationToken,
        relationshipToken: In(
          [...relationshipByUser.values()].map((r) => r.token),
        ),
      })
      .groupBy('oneonone.relationshipToken')
      .getRawMany<{
        relationshipToken: OneOnOneRelationshipToken;
        count: string;
      }>();
    const completedCounts = new Map<OneOnOneRelationshipToken, number>();
    for (const { relationshipToken, count } of rawCompletedCounts) {
      completedCounts.set(relationshipToken, parseInt(count));
    }

    const metrics: Record<UserToken, IOneOnOneMetrics> = {};
    for (const userToken of userTokens) {
      const relationship = relationshipByUser.get(userToken);
      if (!relationship) {
        metrics[userToken] = { completedOneOnOnes: 0, managerType: undefined };
        continue;
      }
      metrics[userToken] = {
        managerType: relationship.scheduleUpdatedDate
          ? relationship.schedule
          : undefined,
        completedOneOnOnes: completedCounts.get(relationship.token) ?? 0,
      };
    }

    return metrics;
  }

  async sendWelcome(organizationToken: OrganizationToken): Promise<void> {
    const oneOnOnesEnabled = await this.featuresService.booleanValue(
      Feature.ENABLE_1ON1s,
      organizationToken,
    );
    if (!oneOnOnesEnabled) {
      throw new BadRequestException();
    }
    const organization = await this.organizationsService.getByToken(
      organizationToken,
    );
    if (!organization) {
      throw new NotFoundException();
    }

    await this.usersService.paginateEnrolledUsers(
      organizationToken,
      async (user) => {
        if (hasManager(user)) {
          await this.userNotificationsService.send({
            recipient: user,
            type: NotificationType.FLINT_WELCOME,
            ...this.renderWelcome(organization, user),
          });
        } else {
          await this.userNotificationsService.send({
            recipient: user,
            type: NotificationType.FLINT_WELCOME_NO_MANAGER,
            ...this.renderNoManagerWelcome(organization),
          });
        }
      },
    );
  }

  renderNoManagerWelcome(
    organization: IOrganization,
  ): IUserNotificationContent {
    const slack = new BlockBuilder()
      .mrkdwn(
        `Welcome to Flint, ${possessive(
          organization.name,
        )} new performance management platform. Get started and add topics to your 1-on-1s.`,
      )
      .actions([
        linkButton(`${process.env.FLINT_WEB_URL}/1on1s`, '1-on-1s', 'primary'),
        linkButton(`${process.env.FLINT_WEB_URL}/`, 'Flint Home'),
      ])
      .getBlocks();

    return {
      slack,
    };
  }

  renderWelcome(
    organization: IOrganization,
    report: IUser,
  ): IUserNotificationContent {
    const managerToken = primaryManagerTokenOf(report);
    const builder = new BlockBuilder()
      .mrkdwn(
        `Welcome to Flint, ${possessive(
          organization.name,
        )} new performance management platform. Get started and add topics to your 1-on-1 agenda with your manager.`,
      )
      .actions([
        linkButton(
          `${process.env.FLINT_WEB_URL}/1on1s/${managerToken}/${report.token}`,
          'Open 1-on-1',
          'primary',
        ),
        linkButton(`${process.env.FLINT_WEB_URL}/`, 'Flint Home'),
      ]);

    return {
      slack: builder.getBlocks(),
    };
  }

  async getOrCreateRelationship(
    userToken1: UserToken,
    userToken2: UserToken,
    organizationToken: OrganizationToken,
  ): Promise<IOneOnOneRelationship> {
    let relationship = await this.relationships.findOne({
      where: [
        {
          ownerUserToken: userToken1,
          counterpartUserToken: userToken2,
        },
        {
          ownerUserToken: userToken2,
          counterpartUserToken: userToken1,
        },
      ],
      relations: {
        counterpartUser: true,
        ownerUser: true,
      },
    });
    if (!relationship) {
      const token = OneOnOneRelationship.generateToken();
      const user1 = await this.usersService.getOrganizationUser(
        userToken1,
        organizationToken,
      );
      const user2 = await this.usersService.getOrganizationUser(
        userToken2,
        organizationToken,
      );
      if (!user1 || !user2) {
        throw new BadRequestException();
      }

      await this.relationships.insert({
        token,
        organizationToken,
        ownerUserToken: user1.token,
        counterpartUserToken: user2.token,
      });
      relationship = await this.relationships.findOne({
        where: { token },
        relations: {
          counterpartUser: true,
          ownerUser: true,
        },
      });
    }

    return relationship;
  }

  async findRelationships(
    userToken: UserToken,
    archived = false,
    entityManager?: EntityManager,
  ) {
    const repository = entityManager
      ? entityManager.getRepository(OneOnOneRelationship)
      : this.relationships;
    const relationships = await repository.find({
      where: [
        {
          ownerUserToken: userToken,
        },
        {
          counterpartUserToken: userToken,
        },
      ],
      relations: {
        counterpartUser: true,
        ownerUser: true,
      },
    });
    const otherUserTokenSet = new Set<UserToken>();
    for (const relationship of relationships) {
      const otherUserToken =
        relationship.ownerUserToken === userToken
          ? relationship.counterpartUserToken
          : relationship.ownerUserToken;
      otherUserTokenSet.add(otherUserToken);
    }
    const { user, managers } = await this.usersService.getSessionUser(
      userToken,
    );
    // TODO(multiple-managers) test this
    for (const manager of managers) {
      if (manager && !otherUserTokenSet.has(manager.token)) {
        relationships.push({
          ownerUser: user,
          counterpartUser: manager,
        } as any);
      }
    }

    for (const team of user.managingTeams) {
      for (const member of team.members) {
        if (member && !otherUserTokenSet.has(member.token)) {
          relationships.push({
            ownerUser: user,
            counterpartUser: member,
          } as any);
        }
      }
    }

    return archived
      ? relationships.filter((relationship) => !!relationship.archivedDate)
      : relationships.filter((relationship) => !relationship.archivedDate);
  }

  async canAccessRelationship(
    token: OneOnOneRelationshipToken,
    userToken: UserToken,
  ) {
    const relationship = await this.relationships.findOneBy({
      token,
    });
    if (
      relationship.ownerUserToken === userToken ||
      relationship.counterpartUserToken === userToken
    ) {
      return relationship;
    }
  }

  findOneRelationship(options: FindManyOptions<OneOnOneRelationship>) {
    return this.relationships.findOne(options);
  }

  async findItemsByTokens(tokens: Array<AgendaItemToken | ActionItemToken>) {
    const agendaItems = await this.agendaItems.find({
      where: { token: In(tokens) },
      relations: {
        journalEntries: true,
        goals: true,
      },
    });
    const actionItems = await this.actionItems.find({
      where: { token: In(tokens) },
    });
    return { agendaItems: normalizeAgendaItems(agendaItems), actionItems };
  }

  async archiveRelationship(
    relationshipToken: OneOnOneRelationshipToken,
    organizationToken: OrganizationToken,
    archive: boolean,
    entityManager?: EntityManager,
  ) {
    return entityManager
      ? await this.archiveRelationshipInternal(
          relationshipToken,
          organizationToken,
          archive,
          entityManager,
        )
      : await this.dataSource.transaction(async (em) => {
          return await this.archiveRelationshipInternal(
            relationshipToken,
            organizationToken,
            archive,
            em,
          );
        });
  }

  private async archiveRelationshipInternal(
    relationshipToken: OneOnOneRelationshipToken,
    organizationToken: OrganizationToken,
    archive: boolean,
    entityManager?: EntityManager,
  ) {
    const { defaultTimezone } = await this.organizationsService.getByToken(
      organizationToken,
    );
    const relationshipRepository =
      entityManager.getRepository(OneOnOneRelationship);
    const relationship = await relationshipRepository.findOne({
      where: { token: relationshipToken },
    });
    if (!relationship) {
      // Nothing to archive.
      return;
    }

    relationship.archivedDate = archive ? new Date() : null;
    if (relationship.schedule !== ScheduleType.AD_HOC) {
      relationship.schedule = ScheduleType.AD_HOC;
      const oneOnOneRepository = entityManager.getRepository(OneOnOne);
      const oneOnOne = await oneOnOneRepository.findOne({
        where: {
          relationshipToken: relationship.token,
          endedDate: IsNull(),
        },
        relations: DEFAULT_RELATIONS,
        order: {
          createdDate: 'DESC',
        },
      });
      await this.ensureSchedule(
        relationship,
        defaultTimezone,
        oneOnOne,
        entityManager,
      );
    }
    await relationshipRepository.save(relationship);
  }

  async updateRelationship(
    currentUser: IOrganizationMember,
    relationshipToken: OneOnOneRelationshipToken,
    updates: Pick<
      IOneOnOneRelationship,
      'startDate' | 'schedule' | 'scheduleUpdatedDate' | 'daysOfWeek'
    >,
  ) {
    const { defaultTimezone } = await this.organizationsService.getByToken(
      currentUser.organizationToken,
    );
    return await this.dataSource.transaction(async (em) => {
      const oneOnOneRepository = em.getRepository(OneOnOne);
      const relationshipRepository = em.getRepository(OneOnOneRelationship);
      const relationship = await relationshipRepository.findOne({
        where: { token: relationshipToken },
      });
      if (updates.schedule && updates.schedule !== relationship.schedule) {
        relationship.scheduleUpdatedDate = new Date();
      }

      relationship.startDate = updates.startDate;
      relationship.schedule = updates.schedule;
      relationship.scheduleUpdatedDate = updates.scheduleUpdatedDate;
      relationship.daysOfWeek = updates.daysOfWeek;

      await relationshipRepository.save(relationship);

      const oneOnOne = await oneOnOneRepository.findOne({
        where: {
          relationshipToken: relationship.token,
          endedDate: IsNull(),
        },
      });

      await this.ensureSchedule(relationship, defaultTimezone, oneOnOne, em);

      await this.handleAlignmentIndicatorRelevantUpdate(
        oneOnOne.token,
        oneOnOne.organizationToken,
      );

      return relationship;
    });
  }

  async getLatestOrCreate(
    currentUser: IOrganizationMember,
    otherUserToken: UserToken,
  ): Promise<IOneOnOneDetails> {
    const relationship = await this.getOrCreateRelationship(
      currentUser.token,
      otherUserToken,
      currentUser.organizationToken,
    );
    let oneOnOne = await this.oneOnOnes.findOne({
      where: {
        relationshipToken: relationship.token,
        endedDate: IsNull(),
      },
      relations: DEFAULT_RELATIONS,
      order: {
        createdDate: 'DESC',
      },
    });

    if (!oneOnOne) {
      const token = OneOnOne.generateToken();
      await this.oneOnOnes.insert({
        token,
        organizationToken: currentUser.organizationToken,
        ownerUserToken: currentUser.token,
        counterpartUserToken: otherUserToken,
        relationshipToken: relationship.token,
      });
      oneOnOne = await this.oneOnOnes.findOne({
        where: {
          ownerUserToken: currentUser.token,
          counterpartUserToken: otherUserToken,
          endedDate: IsNull(),
        },
        relations: DEFAULT_RELATIONS,
      });
    }

    return toOneOnOneDetails(currentUser, oneOnOne);
  }

  async getNotes(
    currentUser: IOrganizationMember,
    oneOnOneToken: OneOnOneToken,
  ) {
    const oneOnOne = await this.oneOnOnes.findOne({
      where: { token: oneOnOneToken },
      relations: DEFAULT_RELATIONS,
    });
    const details = toOneOnOneDetails(currentUser, oneOnOne);
    const otherUser =
      oneOnOne.ownerUser.token === currentUser.token
        ? oneOnOne.counterpartUser
        : oneOnOne.ownerUser;

    return {
      otherUser,
      sharedNotes: details.sharedNotes,
      otherSharedNotes: details.otherSharedNotes,
      privateNote: details.privateNote,
      oneOnOneToken: oneOnOne.token,
    };
  }

  async getEntityNotes(oneOnOneToken: OneOnOneToken) {
    const oneOnOne = await this.oneOnOnes.findOne({
      where: { token: oneOnOneToken },
      relations: DEFAULT_RELATIONS,
    });
    const entityTokens = [
      ...oneOnOne.agenda.map((item) => item.token),
      ...oneOnOne.actionItems.map((item) => item.token),
    ];
    const notes = await this.commentsService.findByEntities(entityTokens);
    const entityNoteMap = groupBy(notes, 'entityToken');
    return entityNoteMap;
  }

  async pastOneOnOne(
    currentUser: IOrganizationMember,
    otherUserToken: UserToken,
    oneOnOneToken: OneOnOneToken,
  ) {
    const oneOnOne = await this.oneOnOnes.findOne({
      where: [
        {
          ownerUserToken: currentUser.token,
          counterpartUserToken: otherUserToken,
          token: oneOnOneToken,
        },
        {
          ownerUserToken: otherUserToken,
          counterpartUserToken: currentUser.token,
          token: oneOnOneToken,
        },
      ],
      relations: DEFAULT_RELATIONS,
    });
    return toOneOnOneDetails(currentUser, oneOnOne);
  }

  async listOneOnOnes(
    currentUser: IOrganizationMember,
    otherUserToken: UserToken,
  ): Promise<Array<Pick<IOneOnOne, 'token' | 'endedDate'>>> {
    const oneOnOnes = await this.oneOnOnes.find({
      where: [
        {
          ownerUserToken: currentUser.token,
          counterpartUserToken: otherUserToken,
        },
        {
          ownerUserToken: otherUserToken,
          counterpartUserToken: currentUser.token,
        },
      ],
      order: {
        endedDate: {
          direction: 'DESC',
          nulls: 'FIRST',
        },
      },
    });

    const sanitized = oneOnOnes.map(({ token, endedDate }: OneOnOne) => ({
      token,
      endedDate,
    }));

    return sanitized;
  }

  async updateSharedNote(
    currentUser: IOrganizationMember,
    oneOnOneToken: OneOnOneToken,
    note: string,
  ) {
    const oneOnOne = await this.oneOnOnes.findOne({
      where: { token: oneOnOneToken },
    });
    await this.oneOnOnes.update(
      { token: oneOnOneToken },
      {
        ownerSharedNote:
          oneOnOne.ownerUserToken === currentUser.token ? note : undefined,
        counterpartSharedNote:
          oneOnOne.counterpartUserToken === currentUser.token
            ? note
            : undefined,
      },
    );
    this.webSocketEvents.publish({
      type: WebSocketEventType.SHARED_NOTES_UPDATED,
      entityToken: oneOnOneToken,
      payload: {
        [currentUser.token]: note,
      },
    });
    await this.recordActivity({
      organizationToken: oneOnOne.organizationToken,
      userToken: currentUser.token,
      relationshipToken: oneOnOne.relationshipToken,
      type: OneOnOneActivityEventType.UPDATE_SHARED_NOTES,
    });
  }

  recordActivity(activityEvent: OneOnOneActivityEvent) {
    return this.activityService.recordActivity(activityEvent);
  }

  async update(oneOnOneToken: OneOnOneToken, attrs: Partial<IOneOnOne>) {
    const oneOnOne = await this.oneOnOnes.findOne({
      where: { token: oneOnOneToken },
      relations: DEFAULT_RELATIONS,
    });
    assign(oneOnOne, attrs);
    await this.oneOnOnes.save(oneOnOne);
  }

  async sortActionItems(
    oneOnOneToken: OneOnOneToken,
    sortedActionItems: ActionItemToken[],
  ) {
    const oneOnOne = await this.oneOnOnes.findOne({
      where: { token: oneOnOneToken },
      relations: DEFAULT_RELATIONS,
    });
    const actionItems = await this.actionItems.find({
      where: {
        token: In(sortedActionItems),
        organizationToken: oneOnOne.organizationToken,
      },
    });
    const actionItemMap = mapByToken(actionItems);
    oneOnOne.sortedActionItems = sortedActionItems.filter((actionItemToken) =>
      actionItemMap.has(actionItemToken),
    );
    await this.oneOnOnes.save(oneOnOne);
  }

  async sortAgendaItems(
    oneOnOneToken: OneOnOneToken,
    sortedAgenda: AgendaItemToken[],
  ) {
    const oneOnOne = await this.oneOnOnes.findOne({
      where: { token: oneOnOneToken },
      relations: DEFAULT_RELATIONS,
    });
    const agendaItems = await this.agendaItems.find({
      where: {
        token: In(sortedAgenda),
        organizationToken: oneOnOne.organizationToken,
      },
    });
    const agendaItemMap = mapByToken(agendaItems);
    oneOnOne.sortedAgenda = sortedAgenda.filter((actionItemToken) =>
      agendaItemMap.has(actionItemToken),
    );
    await this.oneOnOnes.save(oneOnOne);
  }

  async end(
    oneOnOneToken: OneOnOneToken,
    organizationToken: OrganizationToken,
    onlyCloseIfActivity = false,
  ) {
    const organization = await this.organizationsService.getByToken(
      organizationToken,
    );
    if (!organization) {
      throw new BadRequestException();
    }
    const timezone = organization.defaultTimezone;

    await this.dataSource.transaction(async (entityManager) => {
      const oneOnOnesRepository = entityManager.getRepository(OneOnOne);
      const oldOneOnOne = await oneOnOnesRepository.findOne({
        where: { token: oneOnOneToken },
        relations: DEFAULT_RELATIONS,
      });
      if (oldOneOnOne.endedDate) {
        return;
      }
      // This case occurs when the 1:1 has no activity
      // and we try to automatically close a 1:1.
      // If we can't actually end the 1:1, we still
      // have to update its events so the 1:1
      // behaves like the next iteration.
      if (onlyCloseIfActivity && !hasActivity(oldOneOnOne)) {
        if (oldOneOnOne.relationship) {
          await this.ensureSchedule(
            oldOneOnOne.relationship,
            organization.defaultTimezone,
            oldOneOnOne,
            entityManager,
          );
        }
        return;
      }
      oldOneOnOne.endedDate = new Date();
      await oneOnOnesRepository.save(oldOneOnOne);
      const newOneOnOneToken = OneOnOne.generateToken();
      const unresolveTokens = new Set();
      [...oldOneOnOne.agenda, ...oldOneOnOne.actionItems].forEach((item) => {
        if (!item.completedDate) {
          unresolveTokens.add(item.token);
        }
      });
      await oneOnOnesRepository.insert({
        token: newOneOnOneToken,
        organizationToken: oldOneOnOne.organizationToken,
        ownerUserToken: oldOneOnOne.ownerUserToken,
        counterpartUserToken: oldOneOnOne.counterpartUserToken,
        relationshipToken: oldOneOnOne.relationshipToken,
      });
      const newOneOnOne = await oneOnOnesRepository.findOne({
        where: { token: newOneOnOneToken },
        relations: DEFAULT_RELATIONS,
      });
      newOneOnOne.agenda = oldOneOnOne.agenda.filter((item) =>
        unresolveTokens.has(item.token),
      );
      newOneOnOne.sortedAgenda = oldOneOnOne.sortedAgenda.filter((token) =>
        unresolveTokens.has(token),
      );
      newOneOnOne.actionItems = oldOneOnOne.actionItems.filter((item) =>
        unresolveTokens.has(item.token),
      );
      newOneOnOne.sortedActionItems = oldOneOnOne.sortedActionItems.filter(
        (token) => unresolveTokens.has(token),
      );
      await oneOnOnesRepository.save(newOneOnOne);
      if (newOneOnOne.relationship) {
        await this.ensureSchedule(
          newOneOnOne.relationship,
          timezone,
          newOneOnOne,
          entityManager,
        );
      }
    });
    this.webSocketEvents.publish({
      type: WebSocketEventType.ONE_ON_ONE_ENDED,
      entityToken: oneOnOneToken,
    });

    await this.handleAlignmentIndicatorRelevantUpdate(
      oneOnOneToken,
      organizationToken,
    );
  }

  async createGoalAgendaItem(goal: IGoal): Promise<IAgendaItem> {
    if (goal.isPublic && goal.assignedUsers?.length !== 1) {
      return;
    }
    const user = goal.isPublic ? goal.assignedUsers[0] : goal.user;
    const manager = await this.usersService.getPrimaryManagerOf(user);
    if (!manager) {
      return;
    }
    // Ensure a 1:1 with `otherUserToken` already exists.
    const existingOneOnOne = await this.getLatestOrCreate(
      user as IOrganizationMember,
      manager.token,
    );

    return await this.dataSource.transaction(async (entityManager) => {
      const oneOnOneRepository = entityManager.getRepository(OneOnOne);
      const agendaItemRepository = entityManager.getRepository(AgendaItem);
      const oneOnOne = await oneOnOneRepository.findOne({
        where: {
          token: existingOneOnOne.token,
          organizationToken: goal.organizationToken,
        },
        relations: ['agenda', 'agenda.goals'],
        order: {
          createdDate: 'DESC',
        },
      });
      const existingAgendaItem = oneOnOne.agenda.find((a) =>
        a.goals.find((g) => g.token === goal.token),
      );
      if (existingAgendaItem) {
        return existingAgendaItem;
      }

      const agendaItemToken = AgendaItem.generateToken();
      const agendaItem = await agendaItemRepository.save({
        token: agendaItemToken,
        organizationToken: oneOnOne.organizationToken,
        text: `Review goal: [Deleted]`,
        goals: [{ token: goal.token }],
      });
      oneOnOne.agenda.push(agendaItem);
      if (!oneOnOne.sortedAgenda) {
        oneOnOne.sortedAgenda = [];
      }

      oneOnOne.sortedAgenda.push(agendaItem.token);
      await oneOnOneRepository.save(oneOnOne);
      return await agendaItemRepository.findOneBy({ token: agendaItemToken });
    });
  }

  async handleNewJournalCreated(entry: IImpact): Promise<void> {
    const user = entry.user
      ? entry.user
      : await this.usersService.getOrganizationUser(
          entry.userToken,
          entry.organizationToken,
        );
    const manager = await this.usersService.getPrimaryManagerOf(user);
    if (!manager) {
      return;
    }

    const canAccess = await this.impactsService.canAccessEntry(entry, manager);
    if (!canAccess) {
      return;
    }

    // Ensure a 1:1 with `otherUserToken` already exists.
    const existingOneOnOne = await this.getLatestOrCreate(
      user as IOrganizationMember,
      manager.token,
    );

    await this.createJournalAgendaItem(existingOneOnOne.token, entry);
  }

  async createAgendaItem(
    oneOnOneToken: OneOnOneToken,
    text: string | null,
    createdByToken: UserToken | null,
  ) {
    const agendaItem = await this.dataSource.transaction(
      async (entityManager) => {
        const oneOnOneRepository = entityManager.getRepository(OneOnOne);
        const agendaItemRepository = entityManager.getRepository(AgendaItem);
        const oneOnOne = await this.oneOnOnes.findOne({
          where: { token: oneOnOneToken },
          relations: { agenda: true },
        });
        const agendaItemToken = AgendaItem.generateToken();
        const agendaItem = await agendaItemRepository.save({
          token: agendaItemToken,
          organizationToken: oneOnOne.organizationToken,
          text: text?.trim(),
          createdByToken,
        });
        oneOnOne.agenda.push(agendaItem);
        if (!oneOnOne.sortedAgenda) {
          oneOnOne.sortedAgenda = [];
        }

        oneOnOne.sortedAgenda.push(agendaItem.token);
        await oneOnOneRepository.save(oneOnOne);
        this.webSocketEvents.publish({
          type: WebSocketEventType.AGENDA_ITEMS_UPDATED,
          entityToken: oneOnOneToken,
        });
        return await agendaItemRepository.findOneBy({ token: agendaItemToken });
      },
    );

    await this.handleAlignmentIndicatorRelevantUpdate(
      oneOnOneToken,
      agendaItem.organizationToken,
    );
    return agendaItem;
  }

  findActionItems(options: FindManyOptions<ActionItem>) {
    return this.actionItems.find(options);
  }

  async createActionItem(
    oneOnOneToken: OneOnOneToken,
    text: string | null,
    createdByToken: UserToken | null,
  ) {
    const actionItem = await this.dataSource.transaction(
      async (entityManager) => {
        const oneOnOneRepository = entityManager.getRepository(OneOnOne);
        const actionItemRepository = entityManager.getRepository(ActionItem);
        const oneOnOne = await this.oneOnOnes.findOne({
          where: { token: oneOnOneToken },
          relations: {
            actionItems: true,
            ownerUser: true,
            counterpartUser: true,
          },
        });
        let assignedToToken: UserToken;
        if (isManagerOf(oneOnOne.ownerUser, oneOnOne.counterpartUserToken)) {
          assignedToToken = oneOnOne.ownerUser.token;
        } else if (
          isManagerOf(oneOnOne.counterpartUser, oneOnOne.ownerUserToken)
        ) {
          assignedToToken = oneOnOne.counterpartUser.token;
        }

        const actionItemToken = ActionItem.generateToken();
        const actionItem = await actionItemRepository.save({
          token: actionItemToken,
          organizationToken: oneOnOne.organizationToken,
          text: text?.trim(),
          createdByToken,
          assignedToToken,
        });
        oneOnOne.actionItems.push(actionItem);
        if (!oneOnOne.sortedActionItems) {
          oneOnOne.sortedActionItems = [];
        }

        oneOnOne.sortedActionItems.push(actionItem.token);
        await oneOnOneRepository.save(oneOnOne);
        this.webSocketEvents.publish({
          type: WebSocketEventType.ACTION_ITEMS_UPDATED,
          entityToken: oneOnOneToken,
        });
        return await actionItemRepository.findOneBy({ token: actionItemToken });
      },
    );
    return actionItem;
  }

  async updateAgendaItem(
    agendaItemToken: AgendaItemToken,
    updates: IAgendaItemUpdate,
    oneOnOneToken: OneOnOneToken,
  ) {
    const agendaItem = await this.agendaItems.findOneBy({
      token: agendaItemToken,
    });
    assign(agendaItem, updates);
    agendaItem.text = agendaItem.text?.trim();
    await this.agendaItems.save(agendaItem);
    this.webSocketEvents.publish({
      type: WebSocketEventType.AGENDA_ITEMS_UPDATED,
      entityToken: oneOnOneToken,
    });
    return agendaItem;
  }

  async updateActionItem(
    actionItemToken: ActionItemToken,
    updates: IActionItemUpdate,
    oneOnOneToken: OneOnOneToken,
  ) {
    const actionItem = await this.actionItems.findOneBy({
      token: actionItemToken,
    });
    assign(actionItem, updates);
    actionItem.text = actionItem.text?.trim();
    await this.actionItems.save(actionItem);
    this.webSocketEvents.publish({
      type: WebSocketEventType.ACTION_ITEMS_UPDATED,
      entityToken: oneOnOneToken,
    });
    return actionItem;
  }

  async removeAgendaItem(
    oneOnOneToken: OneOnOneToken,
    agendaItemToken: AgendaItemToken,
  ) {
    await this.dataSource.transaction(async (em) => {
      const oneOnOnesRepo = em.getRepository(OneOnOne);
      const agendaItemsRepo = em.getRepository(AgendaItem);
      await agendaItemsRepo.softDelete({ token: Equal(agendaItemToken) });
      const oneOnOnes = await oneOnOnesRepo.find({
        where: { sortedAgenda: ArrayContains([agendaItemToken]) },
        relations: DEFAULT_RELATIONS,
      });
      for (const oneOnOne of oneOnOnes) {
        oneOnOne.sortedAgenda = oneOnOne.sortedAgenda.filter(
          (token) => token !== agendaItemToken,
        );
        oneOnOne.agenda = oneOnOne.agenda.filter(
          (item) => item.token !== agendaItemToken,
        );
      }

      await oneOnOnesRepo.save(oneOnOnes);
    });
    this.webSocketEvents.publish({
      type: WebSocketEventType.AGENDA_ITEMS_UPDATED,
      entityToken: oneOnOneToken,
    });
  }

  async removeActionItem(
    oneOnOneToken: OneOnOneToken,
    actionItemToken: ActionItemToken,
  ) {
    await this.dataSource.transaction(async (em) => {
      const oneOnOnesRepo = em.getRepository(OneOnOne);
      const actionItemsRepo = em.getRepository(ActionItem);
      await actionItemsRepo.softDelete({ token: Equal(actionItemToken) });

      const oneOnOnes = await oneOnOnesRepo.find({
        where: {
          sortedActionItems: ArrayContains([actionItemToken]),
        },
        relations: DEFAULT_RELATIONS,
      });
      for (const oneOnOne of oneOnOnes) {
        oneOnOne.sortedActionItems = oneOnOne.sortedActionItems.filter(
          (token) => token !== actionItemToken,
        );
        oneOnOne.actionItems = oneOnOne.actionItems.filter(
          (item) => item.token !== actionItemToken,
        );
      }

      await oneOnOnesRepo.save(oneOnOnes);
    });
    this.webSocketEvents.publish({
      type: WebSocketEventType.ACTION_ITEMS_UPDATED,
      entityToken: oneOnOneToken,
    });
  }

  async updatePrivateNote(
    currentUser: IOrganizationMember,
    oneOnOneToken: OneOnOneToken,
    note: string,
  ): Promise<void> {
    const oneOnOne = await this.oneOnOnes.findOne({
      where: { token: oneOnOneToken },
    });
    await this.oneOnOnes.update(
      { token: oneOnOneToken },
      {
        ownerPrivateNote:
          oneOnOne.ownerUserToken === currentUser.token ? note : undefined,
        counterpartPrivateNote:
          oneOnOne.counterpartUserToken === currentUser.token
            ? note
            : undefined,
      },
    );
  }

  async addEntityNote(
    currentUser: IOrganizationMember,
    oneOnOneToken: OneOnOneToken,
    entityToken: string,
    text: string,
  ) {
    const note = await this.commentsService.add(currentUser, text, entityToken);
    this.webSocketEvents.publish({
      type: WebSocketEventType.ENTITY_NOTE_ADDED,
      entityToken: oneOnOneToken,
      payload: note,
    });
    return note;
  }

  async updateEntityNote(
    oneOnOneToken: OneOnOneToken,
    entityToken: string,
    commentToken: string,
    text: string,
  ) {
    const note = await this.commentsService.getByToken(commentToken);
    if (note.entityToken !== entityToken) {
      throw new BadRequestException();
    }

    const updatedNote = await this.commentsService.update(commentToken, text);
    this.webSocketEvents.publish({
      type: WebSocketEventType.ENTITY_NOTE_UPDATED,
      entityToken: oneOnOneToken,
      payload: updatedNote,
    });
    return updatedNote;
  }

  async deleteEntityNote(
    oneOnOneToken: OneOnOneToken,
    entityToken: string,
    deletedNoteToken: string,
  ) {
    const note = await this.commentsService.getByToken(deletedNoteToken);
    // note exists but is for different entity
    if (note && note?.entityToken !== entityToken) {
      throw new BadRequestException();
    }

    if (note) {
      await this.commentsService.delete(deletedNoteToken);
    }
    this.webSocketEvents.publish({
      type: WebSocketEventType.ENTITY_NOTE_DELETED,
      entityToken: oneOnOneToken,
      payload: { deletedNoteToken, entityToken },
    });
  }

  canAccess(oneOnOneToken: OneOnOneToken, userToken: UserToken) {
    return this.oneOnOnes.findOne({
      where: [
        { token: oneOnOneToken, ownerUserToken: userToken },
        { token: oneOnOneToken, counterpartUserToken: userToken },
      ],
      relations: DEFAULT_RELATIONS,
    });
  }

  async canUpdateAgendaItem(
    agendaItemToken: AgendaItemToken,
    userToken: UserToken,
  ) {
    if (!userToken) {
      return false;
    }

    const oneOnOne = await this.oneOnOnes.findOne({
      where: {
        agenda: {
          token: agendaItemToken,
        },
      },
      order: { createdDate: 'DESC' },
      relations: {
        agenda: true,
      },
    });
    return (
      oneOnOne?.ownerUserToken === userToken ||
      oneOnOne?.counterpartUserToken === userToken
    );
  }

  async canUpdateActionItem(
    actionItemToken: ActionItemToken,
    userToken: UserToken,
  ) {
    if (!userToken) {
      return false;
    }

    const oneOnOne = await this.oneOnOnes.findOne({
      where: {
        actionItems: {
          token: actionItemToken,
        },
      },
      order: { createdDate: 'DESC' },
      relations: {
        actionItems: true,
      },
    });
    return (
      oneOnOne?.ownerUserToken === userToken ||
      oneOnOne?.counterpartUserToken === userToken
    );
  }

  async recentCompleteOneOnOnes(
    relationshipToken: OneOnOneRelationshipToken,
    organizationToken: OrganizationToken,
    since: Date,
  ): Promise<IOneOnOne[]> {
    return await this.oneOnOnes.find({
      where: {
        relationshipToken,
        organizationToken,
        endedDate: MoreThanOrEqual(since),
      },
      order: {
        endedDate: 'DESC',
      },
      relations: DEFAULT_RELATIONS,
    });
  }

  private async ensureSchedule(
    relationship: OneOnOneRelationship,
    timezone: SupportedTimezone,
    oneOnOne: OneOnOne,
    em: TransactionalEntityManager,
  ) {
    const oneOnOneRepository = em.getRepository(OneOnOne);

    if (relationship.schedule === ScheduleType.AD_HOC) {
      const reminderEventToken = oneOnOne.reminderEventToken;
      if (reminderEventToken) {
        oneOnOne.reminderEventToken = null;
        await oneOnOneRepository.save(oneOnOne);
        await this.scheduledEventsService.delete(
          reminderEventToken,
          oneOnOne.organizationToken,
          em,
        );
      }
      const endEventToken = oneOnOne.endEventToken;
      if (endEventToken) {
        oneOnOne.endEventToken = null;
        await oneOnOneRepository.save(oneOnOne);
        await this.scheduledEventsService.delete(
          endEventToken,
          oneOnOne.organizationToken,
          em,
        );
      }
      return;
    }

    const startDate =
      typeof relationship.startDate === 'string'
        ? parseJSON(relationship.startDate)
        : relationship.startDate;
    const { reminderEventUpdate, endEventUpdate } = nextOneOnOneDate(
      timezone,
      new Date(),
      startDate,
      relationship.schedule,
      relationship.daysOfWeek,
    );

    const existingReminderEventToken = oneOnOne.reminderEventToken;
    const existingReminderEvent = existingReminderEventToken
      ? await this.scheduledEventsService.get(existingReminderEventToken, em)
      : null;

    if (existingReminderEvent && !existingReminderEvent.processedDate) {
      await this.scheduledEventsService.update(
        existingReminderEvent.token,
        reminderEventUpdate,
        em,
      );
    } else {
      const reminderData: OneOnOneEventJobData = {
        eventType: OneOnOneEventType.REMINDER,
        oneOnOneToken: oneOnOne.token,
        organizationToken: oneOnOne.organizationToken,
      };
      const reminderEvent = await this.scheduledEventsService.insert(
        reminderEventUpdate,
        ScheduledEventType.ONE_ON_ONE,
        oneOnOne.organizationToken,
        JSON.stringify(reminderData),
        em,
      );
      oneOnOne.reminderEventToken = reminderEvent.token;
      await oneOnOneRepository.save(oneOnOne);
    }

    const existingEndEventToken = oneOnOne.endEventToken;
    const existingEndEvent = existingEndEventToken
      ? await this.scheduledEventsService.get(existingEndEventToken, em)
      : null;

    if (existingEndEvent && !existingEndEvent.processedDate) {
      await this.scheduledEventsService.update(
        existingEndEvent.token,
        endEventUpdate,
        em,
      );
    } else {
      const endData: OneOnOneEventJobData = {
        eventType: OneOnOneEventType.END,
        oneOnOneToken: oneOnOne.token,
        organizationToken: oneOnOne.organizationToken,
      };
      const endEvent = await this.scheduledEventsService.insert(
        endEventUpdate,
        ScheduledEventType.ONE_ON_ONE,
        oneOnOne.organizationToken,
        JSON.stringify(endData),
        em,
      );
      oneOnOne.endEventToken = endEvent.token;
      await oneOnOneRepository.save(oneOnOne);
    }
  }

  private async createJournalAgendaItem(
    oneOnOneToken: OneOnOneToken,
    entry: IImpact,
  ): Promise<AgendaItem> {
    const entryUser = entry.user
      ? entry.user
      : await this.usersService.getOrganizationUser(
          entry.userToken,
          entry.organizationToken,
        );

    return await this.dataSource.transaction(async (entityManager) => {
      const oneOnOneRepository = entityManager.getRepository(OneOnOne);
      const agendaItemRepository = entityManager.getRepository(AgendaItem);

      const oneOnOne = await this.oneOnOnes.findOne({
        where: {
          token: oneOnOneToken,
          organizationToken: entry.organizationToken,
        },
        relations: {
          agenda: true,
        },
        order: {
          createdDate: 'DESC',
        },
      });

      if (
        oneOnOne.ownerUserToken !== entry.userToken &&
        oneOnOne.counterpartUserToken !== entry.userToken
      ) {
        throw new Error(
          `unexpected oneOnOne users. expected ${entryUser.token} but got ${oneOnOne.ownerUserToken} and ${oneOnOne.counterpartUserToken}`,
        );
      }

      const agendaItemToken = AgendaItem.generateToken();
      const agendaItem = await agendaItemRepository.save({
        token: agendaItemToken,
        organizationToken: oneOnOne.organizationToken,
        text: `Review journal entry: [Deleted]`,
        journalEntries: [{ token: entry.token }],
      });
      oneOnOne.agenda.push(agendaItem);
      if (!oneOnOne.sortedAgenda) {
        oneOnOne.sortedAgenda = [];
      }

      oneOnOne.sortedAgenda.push(agendaItem.token);
      await oneOnOneRepository.save(oneOnOne);
      return await agendaItemRepository.findOneBy({ token: agendaItemToken });
    });
  }

  private async handleAlignmentIndicatorRelevantUpdate(
    oneOnOneToken: OneOnOneToken,
    organizationToken: OrganizationToken,
  ) {
    const oneOnOne = await this.oneOnOnes.findOne({
      where: {
        token: oneOnOneToken,
        organizationToken,
      },
      relations: {
        counterpartUser: true,
        ownerUser: true,
      },
      order: {
        createdDate: 'DESC',
      },
    });

    const isOwnerManager = isManagerOf(
      oneOnOne.counterpartUser,
      oneOnOne.ownerUser.token,
    );
    const isCounterpartManager = isManagerOf(
      oneOnOne.ownerUser,
      oneOnOne.counterpartUser.token,
    );

    // If the 1-on-1 isn't between a manager and their report
    // we don't need to recompute alignment indicators.
    // Since both users could be each other's manager
    // we may recompute alignment indicators for both
    // users.
    if (isOwnerManager) {
      await this.updateAlignmentIndicatorScheduler.addJob({
        organizationToken,
        userToken: oneOnOne.counterpartUserToken,
      });
    }
    if (isCounterpartManager) {
      await this.updateAlignmentIndicatorScheduler.addJob({
        organizationToken,
        userToken: oneOnOne.ownerUserToken,
      });
    }
  }
}

function hasActivity(oneOnOne: OneOnOne) {
  if (oneOnOne.actionItems.some((ai) => !!ai.completedDate)) {
    return true;
  }
  if (oneOnOne.agenda.some((ai) => !!ai.completedDate)) {
    return true;
  }
  if (!!oneOnOne.counterpartSharedNote || !!oneOnOne.ownerSharedNote) {
    return true;
  }

  return false;
}
