import {
  DEFAULT_TIMEZONE,
  createDailyCronAt,
} from '@backend/common/scheduling';
import { FeaturesService } from '@backend/features/features.service';
import { GoalsService } from '@backend/goals/goals.service';
import { ActivityNotificationScheduler } from '@backend/job_queues/ActivityNotificationScheduler';
import { OneOnOnesService } from '@backend/one-on-one/one-on-ones.service';
import { OrganizationsService } from '@backend/organizations/organizations.service';
import { ScheduledJob } from '@backend/scheduler/ScheduledJob';
import { BlockBuilder } from '@backend/slack/blocks';
import { TeamService } from '@backend/team/team.service';
import { UserNotificationsService } from '@backend/user-notifications/user-notifications.service';
import { UsersService } from '@backend/users/users.service';
import { Injectable, Logger } from '@nestjs/common';
import { Feature } from '@shared/features';
import { GoalToken } from '@shared/goals';
import { mapByToken } from '@shared/mapByToken';
import { NotificationType } from '@shared/notitifications';
import { OneOnOneRelationshipToken } from '@shared/one-on-one';
import { IUser, OrganizationToken, UserToken } from '@shared/types';
import { KnownBlock } from '@slack/types';
import { addDays, isMonday } from 'date-fns';
import { Between, Equal, In, IsNull, Not } from 'typeorm';

import { ActivityService } from './activity.service';
import { CheckinActivityEventType } from './activity_event.entity';
import {
  NEW_LINE,
  renderGoalActivitySummary,
  renderList,
  renderOneOnOneActivitySummary,
  renderText,
} from './renderActivitySummary';
import { summarizeGoalActivity } from './summarizeGoalActivity';
import { summarizeOneOnOneActivity } from './summarizeOneOnOneActivity';

class LineBuilder {
  private readonly lines: string[] = [];

  append(line: string) {
    this.lines.push(line);
  }

  join(separator?: string) {
    return this.lines.join(separator);
  }
}

@Injectable()
export class ActivityNotificationsService {
  private readonly logger = new Logger(ActivityService.name);

  constructor(
    private readonly activityService: ActivityService,
    private readonly userNotificationsService: UserNotificationsService,
    private readonly usersService: UsersService,
    private readonly goalsService: GoalsService,
    private readonly oneOnOnesService: OneOnOnesService,
    private readonly teamService: TeamService,
    private readonly organizationsService: OrganizationsService,
    private readonly featuresService: FeaturesService,
    private readonly activityNotificationScheduler: ActivityNotificationScheduler,
  ) {}

  async sendDailyActivityNotification(
    userToken: UserToken,
    startDate: Date = addDays(new Date(), isMonday(new Date()) ? -3 : -1),
    endDate: Date = addDays(new Date(), 1),
  ) {
    const user = await this.usersService.getByToken(userToken);
    const slack = new BlockBuilder().header(
      `:newspaper:  New Flint Activity  :newspaper:`,
    );
    const emailMessage = new LineBuilder();
    const hasOneOnOneActivity = await this.appendOneOnOnesActivity(
      user,
      startDate,
      endDate,
      slack,
      emailMessage,
    );
    const hasCheckinsActivity = await this.appendCheckinsActivity(
      user,
      startDate,
      endDate,
      slack,
      emailMessage,
    );
    const hasGoalsActivity = await this.appendGoalsActivity(
      user,
      startDate,
      endDate,
      slack,
      emailMessage,
    );

    if (!hasCheckinsActivity && !hasGoalsActivity && !hasOneOnOneActivity) {
      return;
    }

    return await this.userNotificationsService.send({
      recipient: user,
      slack: slack.getBlocks(),
      email: {
        message: emailMessage.join('<br>'),
        subject: 'New Flint Activity',
        title: `📰 New Flint Activity 📰`,
      },
      type: NotificationType.GOALS_ACTIVITY,
    });
  }

  private async appendGoalsActivity(
    user: IUser,
    startDate: Date,
    endDate: Date,
    slackBlocks: BlockBuilder<any>,
    emailMessage: LineBuilder,
  ) {
    const relevantGoals = await this.goalsService.getRelevantGoals(
      user.token,
      user.organizationToken,
      true,
    );
    const relevantGoalTokens = relevantGoals.map((goal) => goal.token);
    const activityEvents = await this.activityService.findActivity({
      where: {
        organizationToken: Equal(user.organizationToken),
        createdDate: Between(startDate, endDate),
        userToken: Not(Equal(user.token)),
        goalToken: In(relevantGoalTokens),
      },
    });
    const goalActivitySummaries = summarizeGoalActivity(activityEvents);
    const goalActivity: Record<
      GoalToken,
      { slack: KnownBlock; email: string }
    > = {};
    const goalTokens: GoalToken[] = Object.keys(goalActivitySummaries) as any;
    for (const goalToken of goalTokens) {
      const goal = await this.goalsService.findOne({
        where: { token: Equal(goalToken) },
      });
      goalActivity[goalToken] = renderGoalActivitySummary(
        goal,
        goalActivitySummaries[goalToken],
      );
    }
    const activity = Object.values(goalActivity);
    if (activity.length === 0) {
      return false;
    }

    slackBlocks
      .divider()
      .mrkdwn(`:dart:  *GOALS*  :dart:`)
      .concat(activity.map((a) => a.slack));

    emailMessage.append(
      renderText('🎯 GOALS 🎯', { bold: true, header: true }),
    );
    emailMessage.append(NEW_LINE);
    for (const item of activity) {
      emailMessage.append(item.email);
      emailMessage.append(NEW_LINE);
    }
    return true;
  }

  private async appendCheckinsActivity(
    user: IUser,
    startDate: Date,
    endDate: Date,
    slackBlocks: BlockBuilder<any>,
    emailMessage: LineBuilder,
  ) {
    const teams = await this.teamService.getTeamsByManagers(
      user.organizationToken,
      [user.token],
    );
    const memberUserTokens = teams.flatMap((team) =>
      team.members.map((member) => member.token),
    );
    const userMap = mapByToken(teams.flatMap((team) => team.members));
    const activityEvents = await this.activityService.findActivity({
      where: {
        organizationToken: Equal(user.organizationToken),
        createdDate: Between(startDate, endDate),
        userToken: In(memberUserTokens),
        type: CheckinActivityEventType.CHECKIN_CREATED,
      },
    });
    if (activityEvents.length === 0) {
      return false;
    }

    const checkinsListMarkdown = new LineBuilder();
    const checkinsListHtml = [];
    for (const activityEvent of activityEvents) {
      const user = userMap.get(activityEvent.userToken);
      const checkinUrl = `${process.env.FLINT_WEB_URL}/checkins/${activityEvent.participantToken}`;
      checkinsListMarkdown.append(
        `• ${user.name} submitted their <${checkinUrl}|check-in>`,
      );
      checkinsListHtml.push(
        `${user.name} submitted their <a clicktracking="off" href="${checkinUrl}" target="_blank")>check-in</a>`,
      );
    }
    slackBlocks
      .divider()
      .mrkdwn(`✅  *CHECK-INS*  ✅`)
      .mrkdwn(checkinsListMarkdown.join('\n'));
    emailMessage.append(
      renderText('✅ CHECK-INS ✅', { bold: true, header: true }),
    );
    emailMessage.append(NEW_LINE);
    emailMessage.append(renderList(checkinsListHtml));
    return true;
  }

  private async appendOneOnOnesActivity(
    user: IUser,
    startDate: Date,
    endDate: Date,
    slackBlocks: BlockBuilder<any>,
    emailMessage: LineBuilder,
  ) {
    const relationships = await this.oneOnOnesService.findRelationships(
      user.token,
    );
    const relevantRelationshipTokens = relationships.map(
      (relationship) => relationship.token,
    );

    const activityEvents = await this.activityService.findActivity({
      where: {
        organizationToken: Equal(user.organizationToken),
        createdDate: Between(startDate, endDate),
        userToken: Not(Equal(user.token)),
        relationshipToken: In(relevantRelationshipTokens),
      },
      order: {
        createdDate: 'ASC',
      },
    });
    const activitySummaries = summarizeOneOnOneActivity(activityEvents);
    const activityMap: Record<
      OneOnOneRelationshipToken,
      { slack: KnownBlock; email: string }
    > = {};
    const relationshipTokens: OneOnOneRelationshipToken[] = Object.keys(
      activitySummaries,
    ) as any;
    for (const relationshipToken of relationshipTokens) {
      const relationship = await this.oneOnOnesService.findOneRelationship({
        where: { token: Equal(relationshipToken) },
        relations: {
          ownerUser: true,
          counterpartUser: true,
        },
      });
      const activitySummary = activitySummaries[relationshipToken];
      const { agendaItems, actionItems } =
        await this.oneOnOnesService.findItemsByTokens(
          Object.keys(activitySummary.itemUpdates) as any,
        );
      activityMap[relationshipToken] = renderOneOnOneActivitySummary(
        user,
        relationship,
        activitySummary,
        agendaItems,
        actionItems,
      );
    }
    const activityList = Object.values(activityMap);
    if (activityList.length === 0) {
      return false;
    }

    slackBlocks
      .divider()
      .mrkdwn(`📆  *1-ON-1s*  📆`)
      .concat(activityList.map((a) => a.slack));

    emailMessage.append(
      renderText('📆 1-ON-1s 📆', { bold: true, header: true }),
    );
    emailMessage.append(NEW_LINE);
    for (const item of activityList) {
      emailMessage.append(item.email);
      emailMessage.append(NEW_LINE);
    }
    return true;
  }

  async scheduleActivityNotifications(organizationToken: OrganizationToken) {
    const organization = await this.organizationsService.getByToken(
      organizationToken,
    );
    if (!organization?.activationDate) {
      return;
    }

    const publicGoalsEnabled = await this.featuresService.booleanValue(
      Feature.PUBLIC_GOALS,
      organizationToken,
    );
    if (!publicGoalsEnabled) {
      return;
    }

    const users = await this.usersService.findAllOrganizationUsers(
      organizationToken,
    );
    for (const user of users) {
      await this.activityNotificationScheduler.addJob({
        userToken: user.token,
      });
    }
  }

  @ScheduledJob({
    cron: createDailyCronAt(9),
    tz: DEFAULT_TIMEZONE,
  })
  async scheduleAllActivityNotifications() {
    const organizations = await this.organizationsService.find({
      where: { activationDate: Not(IsNull()), sandboxMode: false },
    });
    for (const organization of organizations) {
      try {
        this.logger.log(
          `Scheduling activity notifications for ${organization.token} (${organization.name})`,
        );
        await this.scheduleActivityNotifications(organization.token);
      } catch (error) {
        this.logger.error(
          `Failed to schedule activity notifications for ${organization.token} (${organization.name})`,
        );
      }
    }
  }
}
