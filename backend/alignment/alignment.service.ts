import { ICustomerUserSnapshot } from '@backend/auth/session_user';
import {
  DEFAULT_TIMEZONE,
  createDailyCronAt,
} from '@backend/common/scheduling';
import { FeaturesService } from '@backend/features/features.service';
import { ImpactsService } from '@backend/impacts/impacts.service';
import { UpdateAlignmentIndicatorScheduler } from '@backend/job_queues/UpdateAlignmentIndicatorScheduler';
import { OneOnOnesService } from '@backend/one-on-one/one-on-ones.service';
import { OrganizationsService } from '@backend/organizations/organizations.service';
import { ScheduledJob } from '@backend/scheduler/ScheduledJob';
import { BlockBuilder, linkButton } from '@backend/slack/blocks';
import {
  IUserNotificationContent,
  UserNotificationsService,
} from '@backend/user-notifications/user-notifications.service';
import { UsersService } from '@backend/users/users.service';
import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  ALIGNMENT_INDICATOR_NAMES,
  ALIGNMENT_STATE_NAMES,
  ALIGNMENT_TYPE_ORDER,
  AlignmentState,
  AlignmentType,
  IAlignmentIndicator,
  IAlignmentIndicatorData,
  IJournalAlignmentIndicator,
  IJournalAlignmentIndicatorData,
  IOneOnOneAlignmentIndicator,
  TeamAlignmentIndicators,
  createJournalEntryLink,
  journalAlignmentCallToAction,
  oneOnOneAlignmentCallToAction,
  suggestJournalEntryLink,
} from '@shared/alignment';
import { Feature } from '@shared/features';
import { NotificationType } from '@shared/notitifications';
import { possessive } from '@shared/possessive';
import {
  IOrganization,
  IUser,
  OrganizationToken,
  UserRole,
  UserToken,
} from '@shared/types';
import { hasManager } from '@shared/users';
import { addMonths, addWeeks, max } from 'date-fns';
import { isEqual, sortBy } from 'lodash';
import { Between, DataSource, In, Repository } from 'typeorm';

import { AlignmentConfiguration } from './alignment_configuration.entity';
import { AlignmentEnrollmentService } from './alignment_enrollment.service';
import { AlignmentIndicator } from './alignment_indicator.entity';
import { computeJournalAlignmentData } from './computeJournalAlignmentData';
import { computeJournalAlignmentState } from './computeJournalAlignmentState';
import { computeOneOnOneAlignmentState } from './computeOneOnOneAlignmentState';
import { HistoricalAlignmentIndicator } from './historical_alignment_indicator.entity';
import { AlignmentSettingsService } from './settings/alignment.settings.service';

const DEFAULT_RELATIONS = ['user'];

@Injectable()
export class AlignmentService {
  constructor(
    @InjectRepository(AlignmentConfiguration)
    private readonly alignmentConfiguration: Repository<AlignmentConfiguration>,
    @InjectRepository(AlignmentIndicator)
    private readonly alignmentIndicators: Repository<AlignmentIndicator>,
    private readonly dataSource: DataSource,
    private readonly usersService: UsersService,
    private readonly oneOnOnesService: OneOnOnesService,
    private readonly organizationsService: OrganizationsService,
    private readonly updateAlignmentIndicatorScheduler: UpdateAlignmentIndicatorScheduler,
    private readonly impactsService: ImpactsService,
    private readonly featuresService: FeaturesService,
    private readonly userNotificationsService: UserNotificationsService,
    private readonly alignmentEnrollmentService: AlignmentEnrollmentService,
    private readonly alignmentSettingsService: AlignmentSettingsService,
  ) {}

  async teamAlignmentIndicators(
    currentUser: ICustomerUserSnapshot,
    userToken: UserToken,
  ): Promise<TeamAlignmentIndicators> {
    const authorized = await this.usersService.userReportsInto(
      userToken,
      currentUser.token,
    );
    if (!authorized) {
      throw new BadRequestException();
    }

    const reports = await this.usersService.getReports(
      userToken,
      currentUser.organizationToken,
    );
    const reportTokens = reports.map((r) => r.token);
    if (reports.length === 0) {
      return {};
    }

    const enrollment = await this.alignmentEnrollmentService.areUsersEnrolled(
      currentUser.organizationToken,
      reportTokens,
    );

    const enrolledUserTokens = Object.keys(enrollment).filter(
      (userToken: UserToken) => enrollment[userToken],
    );

    const teamIndicators: TeamAlignmentIndicators = {};
    for (const userToken of reportTokens) {
      teamIndicators[userToken] = {
        user: reports.find((r) => r.token === userToken),
        indicators: [],
      };
    }

    const enabledTypes = await this.getEnabledTypes(
      currentUser.organizationToken,
    );
    const existingIndicators = await this.alignmentIndicators.find({
      where: {
        userToken: In(enrolledUserTokens),
        organizationToken: currentUser.organizationToken,
        type: In(enabledTypes),
      },
      relations: DEFAULT_RELATIONS,
    });

    for (const indicator of existingIndicators) {
      teamIndicators[indicator.userToken].indicators.push(indicator);
    }

    return teamIndicators;
  }

  async getAlignmentIndicators(
    currentUser: ICustomerUserSnapshot,
    userToken: UserToken,
  ): Promise<IAlignmentIndicator[]> {
    const authorized =
      currentUser.role === UserRole.HR_ADMIN ||
      (await this.usersService.userReportsInto(userToken, currentUser.token));
    if (!authorized) {
      throw new BadRequestException();
    }

    const enrolled = await this.alignmentEnrollmentService.isEnrolled(
      currentUser.organizationToken,
      userToken,
    );
    if (!enrolled) {
      return [];
    }

    const enabledTypes = await this.getEnabledTypes(
      currentUser.organizationToken,
    );
    const indicators = await this.alignmentIndicators.find({
      where: {
        userToken,
        organizationToken: currentUser.organizationToken,
        type: In(enabledTypes),
      },
      relations: DEFAULT_RELATIONS,
    });

    return sortBy(indicators, (indicator) => {
      return ALIGNMENT_TYPE_ORDER.indexOf(indicator.type);
    });
  }

  @ScheduledJob({
    cron: createDailyCronAt(6),
    tz: DEFAULT_TIMEZONE,
  })
  async scheduleAllAlignmentIndicatorUpdates() {
    let attempts = 0;
    let currentResults = 0;
    let skip = 0;
    do {
      const organizations = await this.organizationsService.findWhere(
        skip,
        1000,
        {
          sandboxMode: false,
        },
      );
      currentResults = organizations.results.length;
      skip += organizations.results.length;

      for (const organization of organizations.results) {
        await this.scheduleAlignmentIndicatorUpdates(organization);
      }
      attempts++;
    } while (currentResults > 0 && attempts < 500);
  }

  async scheduleAlignmentIndicatorUpdates(organization: IOrganization) {
    if (!organization.activationDate) {
      return;
    }
    const alignmentEnabled = await this.featuresService.booleanValue(
      Feature.ENABLE_ALIGNMENT_INDICATORS,
      organization.token,
    );
    if (!alignmentEnabled) {
      return;
    }

    const alignmentConfiguration = await this.alignmentConfiguration.findOne({
      where: { organizationToken: organization.token },
    });
    if (!alignmentConfiguration) {
      return;
    }

    const users = await this.alignmentEnrollmentService.getEnrolledUsers(
      organization.token,
    );
    for (const user of users) {
      await this.updateAlignmentIndicatorScheduler.addJob({
        userToken: user.token,
        organizationToken: organization.token,
      });
    }
  }

  async updateOneOnOneAlignmentIndicator(user: IUser) {
    if (!hasManager(user)) {
      return;
    }
    const oneOnOnesEnabled = await this.featuresService.booleanValue(
      Feature.ENABLE_1ON1s,
      user.organizationToken,
    );
    if (!oneOnOnesEnabled) {
      return;
    }

    const newState = await this.computeOneOnOneAlignmentState(user);
    const updated = await this.updateAlignmentIndicator(
      user,
      AlignmentType.ACTIVE_ONE_ON_ONES,
      newState,
      null,
    );
    if (!updated) {
      return;
    }
    await this.handleOneOnOneAlignmentChange(
      user,
      updated.oldIndicator as IOneOnOneAlignmentIndicator | null,
      updated.newIndicator as IOneOnOneAlignmentIndicator,
    );
  }

  private async handleOneOnOneAlignmentChange(
    user: IUser,
    oldIndicator: IOneOnOneAlignmentIndicator | null,
    newIndicator: IOneOnOneAlignmentIndicator,
  ): Promise<void> {
    if (
      !oldIndicator ||
      oldIndicator.state === newIndicator.state ||
      oldIndicator.state !== AlignmentState.GREEN ||
      newIndicator.state === AlignmentState.GREEN ||
      !hasManager(user)
    ) {
      return;
    }

    const manager = await this.usersService.getPrimaryManagerOf(user);

    await this.userNotificationsService.send({
      ...this.renderReportOneOnOneNotification(manager, newIndicator),
      recipient: user,
      type: NotificationType.ALIGNMENT_ONE_ON_ONE_WARNING,
    });
    await this.userNotificationsService.send({
      ...this.renderManagerOneOnOneNotification(manager, newIndicator),
      recipient: manager,
      type: NotificationType.ALIGNMENT_ONE_ON_ONE_MANAGER_WARNING,
    });

    // Disabling adding the 1-on-1 agenda topic for now.
    // await this.addOneOnOneAgendaItem(user, manager, newIndicator, oldIndicator);
  }

  private async addOneOnOneAgendaItem(
    user: IUser,
    manager: IUser,
    newIndicator: IOneOnOneAlignmentIndicator,
    oldIndicator: IOneOnOneAlignmentIndicator,
  ) {
    const oneOnOne = await this.oneOnOnesService.getLatestOrCreate(
      user as ICustomerUserSnapshot,
      manager.token,
    );
    const indicatorName = ALIGNMENT_INDICATOR_NAMES[newIndicator.type];

    const oldStateName =
      ALIGNMENT_STATE_NAMES[oldIndicator.state].toLowerCase();
    const newStateName =
      ALIGNMENT_STATE_NAMES[newIndicator.state].toLowerCase();
    const agendaText =
      newIndicator.state === AlignmentState.YELLOW
        ? `${possessive(
            user.name,
          )} ${indicatorName} indicator is no longer ${oldStateName}`
        : `${possessive(
            user.name,
          )} ${indicatorName} indicator is ${newStateName}`;
    await this.oneOnOnesService.createAgendaItem(
      oneOnOne.token,
      agendaText,
      null,
    );
  }

  private async getEnabledTypes(organizationToken: OrganizationToken) {
    const settings = await this.alignmentSettingsService.getSettings(
      organizationToken,
    );
    const enabledTypes: AlignmentType[] = [];
    if (settings.journalAlignmentEnabled) {
      enabledTypes.push(AlignmentType.ACTIVE_JOURNAL);
    }
    if (settings.oneOnOnesAlignmentEnabled) {
      enabledTypes.push(AlignmentType.ACTIVE_ONE_ON_ONES);
    }

    return enabledTypes;
  }

  private renderReportOneOnOneNotification(
    manager: IUser,
    indicator: IOneOnOneAlignmentIndicator,
  ): IUserNotificationContent {
    const indicatorName =
      ALIGNMENT_INDICATOR_NAMES[indicator.type].toLowerCase();
    const ctaText = oneOnOneAlignmentCallToAction(true, indicator);
    const text = `Your ${indicatorName} alignment indicator is no longer on track.\n${ctaText}`;
    const blocks = new BlockBuilder()
      .text(text)
      .actions([
        linkButton(
          `${process.env.FLINT_WEB_URL}/1on1s/${manager.token}/${indicator.userToken}`,
          'Open 1-on-1',
          'primary',
        ),
        linkButton(`${process.env.FLINT_WEB_URL}/alignment`, 'View in Flint'),
      ])
      .getBlocks();

    return { slack: blocks };
  }

  private renderManagerOneOnOneNotification(
    manager: IUser,
    indicator: IOneOnOneAlignmentIndicator,
  ) {
    const indicatorName =
      ALIGNMENT_INDICATOR_NAMES[indicator.type].toLowerCase();
    const ctaText = oneOnOneAlignmentCallToAction(false, indicator);
    const text = `${possessive(
      indicator.user.name,
    )} ${indicatorName} alignment indicator is no longer on track.\n${ctaText}`;
    const blocks = new BlockBuilder()
      .mrkdwn(text)
      .actions([
        linkButton(
          `${process.env.FLINT_WEB_URL}/1on1s/${manager.token}/${indicator.userToken}`,
          'Open 1-on-1',
          'primary',
        ),
        linkButton(
          `${process.env.FLINT_WEB_URL}/alignment/${indicator.userToken}`,
          'View in Flint',
        ),
      ])
      .getBlocks();

    return { slack: blocks };
  }

  async updateJournalAlignmentIndicator(
    user: IUser,
    journalAlignmentThreshold?: number,
  ) {
    const journalEnabled = await this.featuresService.booleanValue(
      Feature.JOURNAL,
      user.organizationToken,
    );
    if (!journalEnabled) {
      return;
    }

    const { state, data } = await this.computeJournalAlignmentState(
      user,
      journalAlignmentThreshold,
    );
    const updated = await this.updateAlignmentIndicator(
      user,
      AlignmentType.ACTIVE_JOURNAL,
      state,
      data,
    );
    if (!updated) {
      return;
    }
    await this.handleJournalAlignmentChange(
      user,
      updated.oldIndicator as IJournalAlignmentIndicator | null,
      updated.newIndicator as IJournalAlignmentIndicator,
    );
  }

  private async handleJournalAlignmentChange(
    user: IUser,
    oldIndicator: IJournalAlignmentIndicator | null,
    newIndicator: IJournalAlignmentIndicator,
  ): Promise<void> {
    if (
      !oldIndicator ||
      oldIndicator.state === newIndicator.state ||
      oldIndicator.state !== AlignmentState.GREEN ||
      newIndicator.state === AlignmentState.GREEN
    ) {
      return;
    }

    await this.userNotificationsService.send({
      recipient: user,
      type: NotificationType.ALIGNMENT_JOURNAL_WARNING,
      ...this.renderReportJournalAlignmentIndicatorNotification(newIndicator),
    });

    if (!hasManager(user)) {
      return;
    }
    const manager = await this.usersService.getPrimaryManagerOf(user);
    if (!manager) {
      return;
    }

    // Disabling adding the 1-on-1 agenda topic for now.
    // await this.addJournalAgendaItem(user, manager, oldIndicator, newIndicator);

    await this.userNotificationsService.send({
      recipient: manager,
      type: NotificationType.ALIGNMENT_JOURNAL_MANAGER_WARNING,
      ...this.renderManagerJournalAlignmentIndicatorNotification(newIndicator),
    });
  }

  private async addJournalAgendaItem(
    user: IUser,
    manager: IUser,
    oldIndicator: IJournalAlignmentIndicator,
    newIndicator: IJournalAlignmentIndicator,
  ) {
    const oneOnOne = await this.oneOnOnesService.getLatestOrCreate(
      user as ICustomerUserSnapshot,
      manager.token,
    );
    const indicatorName =
      ALIGNMENT_INDICATOR_NAMES[AlignmentType.ACTIVE_JOURNAL];

    const oldStateName =
      ALIGNMENT_STATE_NAMES[oldIndicator.state].toLowerCase();
    const newStateName =
      ALIGNMENT_STATE_NAMES[newIndicator.state].toLowerCase();
    const agendaText =
      newIndicator.state === AlignmentState.YELLOW
        ? `${possessive(
            user.name,
          )} ${indicatorName} indicator is no longer ${oldStateName}`
        : `${possessive(
            user.name,
          )} ${indicatorName} indicator is ${newStateName}`;
    await this.oneOnOnesService.createAgendaItem(
      oneOnOne.token,
      agendaText,
      null,
    );
  }

  private renderReportJournalAlignmentIndicatorNotification(
    indicator: IJournalAlignmentIndicator,
  ): IUserNotificationContent {
    const ctaLink = createJournalEntryLink(indicator.data);
    const ctaText = journalAlignmentCallToAction(
      true /* isReport */,
      indicator,
    );
    const text = `Your ${
      ALIGNMENT_INDICATOR_NAMES[indicator.type]
    } alignment indicator is no longer on track.\n${ctaText}`;
    const blocks = new BlockBuilder()
      .text(text)
      .actions([
        linkButton(
          `${process.env.FLINT_WEB_URL}${ctaLink}`,
          'Create an Entry',
          'primary',
        ),
        linkButton(`${process.env.FLINT_WEB_URL}/alignment`, 'View in Flint'),
      ])
      .getBlocks();

    return { slack: blocks };
  }

  private renderManagerJournalAlignmentIndicatorNotification(
    indicator: IJournalAlignmentIndicator,
  ): IUserNotificationContent {
    const ctaLink = suggestJournalEntryLink(indicator);
    const ctaText = journalAlignmentCallToAction(
      false /* isReport */,
      indicator,
    );
    const text = `${possessive(indicator.user.name)} ${
      ALIGNMENT_INDICATOR_NAMES[indicator.type]
    } alignment indicator is no longer on track.\n${ctaText}`;
    const blocks = new BlockBuilder()
      .text(text)
      .actions([
        linkButton(
          `${process.env.FLINT_WEB_URL}${ctaLink}`,
          'Suggest an Entry',
          'primary',
        ),
        linkButton(
          `${process.env.FLINT_WEB_URL}/alignment/${indicator.userToken}`,
          'View in Flint',
        ),
      ])
      .getBlocks();

    return { slack: blocks };
  }

  /**
   *
   * @returns The state/data that was replaced, or null if
   * the indicator's state and didn't both didn't change.
   */
  private async updateAlignmentIndicator(
    user: IUser,
    type: AlignmentType,
    newState: AlignmentState,
    newData: IAlignmentIndicatorData,
  ): Promise<{
    oldIndicator: AlignmentIndicator | null;
    newIndicator: AlignmentIndicator;
  } | null> {
    const { token: userToken, organizationToken } = user;
    const manager = await this.usersService.getPrimaryManagerOf(user);

    return await this.dataSource.transaction(async (em) => {
      const historicalRepository = em.getRepository(
        HistoricalAlignmentIndicator,
      );
      const repository = em.getRepository(AlignmentIndicator);
      const existing = await repository.findOne({
        where: {
          userToken,
          organizationToken,
          type,
        },
      });
      if (!existing) {
        const token = AlignmentIndicator.generateToken();
        await repository.save({
          token,
          organizationToken,
          userToken,
          managerToken: manager?.token,
          type,
          state: newState,
          data: newData,
          lastEvaluatedDate: new Date(),
        });
        const newIndicator = await repository.findOne({
          where: {
            token,
            organizationToken,
          },
          relations: DEFAULT_RELATIONS,
        });
        return { oldIndicator: null, newIndicator };
      }

      const existingState = existing.state;
      const existingData = existing.data;
      if (existingState === newState && isEqual(existingData, newData)) {
        existing.lastEvaluatedDate = new Date();
        await repository.save(existing);
        return null;
      }

      await historicalRepository.save({
        ...existing,
        token: HistoricalAlignmentIndicator.generateToken(),
        alignmentIndicatorToken: existing.token,
      });

      await repository.save({
        ...existing,
        state: newState,
        data: newData,
        lastEvaluatedDate: new Date(),
      });

      const newIndicator = await repository.findOne({
        where: {
          token: existing.token,
          organizationToken,
        },
        relations: DEFAULT_RELATIONS,
      });
      return { oldIndicator: { ...existing }, newIndicator };
    });
  }

  private async computeOneOnOneAlignmentState(
    user: IUser,
  ): Promise<AlignmentState> {
    if (!hasManager(user)) {
      return AlignmentState.GREEN;
    }

    const manager = await this.usersService.getPrimaryManagerOf(user);
    const relationship = await this.oneOnOnesService.getOrCreateRelationship(
      user.token,
      manager.token,
      user.organizationToken,
    );
    const recentOneOnOnes = await this.oneOnOnesService.recentCompleteOneOnOnes(
      relationship.token,
      user.organizationToken,
      addWeeks(new Date(), -4),
    );
    const fastMode = await this.featuresService.booleanValue(
      Feature.ALIGNMENT_INDICATOR_FAST_MODE,
      user.organizationToken,
    );
    const enrollmentDate =
      await this.alignmentEnrollmentService.getEnrollmentDate(
        user.token,
        user.organizationToken,
      );
    return computeOneOnOneAlignmentState(
      relationship.schedule,
      recentOneOnOnes,
      enrollmentDate,
      relationship.scheduleUpdatedDate,
      fastMode,
    );
  }

  private async computeJournalAlignmentState(
    user: IUser,
    journalAlignmentThreshold?: number,
  ): Promise<{ state: AlignmentState; data: IJournalAlignmentIndicatorData }> {
    const twoMonthsAgo = addMonths(new Date(), -2);
    const now = new Date();

    const [entries] = await this.impactsService.findAndCount({
      where: {
        userToken: user.token,
        date: Between(twoMonthsAgo, now),
      },
    });
    const enrollmentDate =
      await this.alignmentEnrollmentService.getEnrollmentDate(
        user.token,
        user.organizationToken,
      );

    const startDate = max([enrollmentDate, twoMonthsAgo]);
    return {
      state: computeJournalAlignmentState(
        entries,
        startDate,
        journalAlignmentThreshold,
      ),
      data: computeJournalAlignmentData(
        entries,
        startDate,
        journalAlignmentThreshold,
      ),
    };
  }
}
