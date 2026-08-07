import { CommentsService } from '@backend/comments/comments.service';
import { IEmailTemplateParams } from '@backend/email/email.service';
import { FeaturesService } from '@backend/features/features.service';
import { FeedbackService } from '@backend/feedback/feedback.service';
import { NotificationsService } from '@backend/notifications/notifications.service';
import { OrganizationsService } from '@backend/organizations/organizations.service';
import { BlockBuilder, actionButton, linkButton } from '@backend/slack/blocks';
import { SlackNotificationsService } from '@backend/slack/notifications/slack_notifications.service';
import { ButtonAction } from '@backend/slack_interactions/interactions';
import { UserNotificationsService } from '@backend/user-notifications/user-notifications.service';
import { UsersService } from '@backend/users/users.service';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Feature } from '@shared/features';
import {
  IImpact,
  IManagerImpactSummary,
  IManagerImpactSummaryMetrics,
  ISuggestedEntry,
  ImpactToken,
  SuggestedEntryType,
} from '@shared/impacts';
import { NotificationType } from '@shared/notitifications';
import { IUser, OrganizationToken, TaskToken } from '@shared/types';
import { hasManager, isManagerOf } from '@shared/users';
import { KnownBlock } from '@slack/types';
import { differenceInHours, format } from 'date-fns';
import pluralize from 'pluralize';
import { Between, In, Repository } from 'typeorm';

import { suggestEntryButton } from './blocks';
import { Impact } from './impact.entity';
import { renderEntryFeedbackRequest } from './slack/renderEntryFeedbackRequest';
import {
  journalNewUrl,
  journalUrl,
  requestsJournalUrl,
  teamJournalEntryUrl,
  teamMembersUrl,
  teamUserJournalUrl,
} from './urls';

export const CREATION_INACTIVITY_THRESHOLD_DAYS = 2;
export const MANAGER_INACTIVITY_THRESHOLD_DAYS = 6;

@Injectable()
export class ImpactEntryNotifications {
  constructor(
    @InjectRepository(Impact)
    private readonly impactEntries: Repository<Impact>,
    private readonly usersService: UsersService,
    private readonly slackNotificationsService: SlackNotificationsService,
    private readonly userNotifications: UserNotificationsService,
    private readonly commentsService: CommentsService,
    private readonly feedbackService: FeedbackService,
    private readonly featuresService: FeaturesService,
    private readonly notificationsService: NotificationsService,
    private readonly organizationService: OrganizationsService,
  ) {}

  async sendCreateReminder(user: IUser) {
    const lastCreateReminder = await this.notificationsService.findMostRecent(
      user.token,
      NotificationType.IMPACT_ENTRY_CREATE_REMINDER,
    );
    const hoursSinceReminderSent = lastCreateReminder
      ? differenceInHours(new Date(), new Date(lastCreateReminder.createdDate))
      : Number.MAX_VALUE;
    // requests to resend create reminder in roughly ~3 days since
    // last successful will be ignored. If a partial failure happens Fri @ 1pm,
    // we have until Monday @ 2pm in order to resend such that only failed
    // notifications get resent while next week's reminder will be unaffected
    if (hoursSinceReminderSent <= 73) {
      return null;
    }

    const email: IEmailTemplateParams = {
      subject: `It's time to add your recent work to your journal`,
      message: `It's time to add your recent work to your journal. Take a moment to create an entry now.`,
      buttonText: `Create an Entry`,
      buttonLink: journalNewUrl,
    };

    const githubIntegrationEnabled = await this.featuresService.booleanValue(
      Feature.GITHUB_INTEGRATION,
      user.organizationToken,
    );
    const builder = new BlockBuilder()
      .mrkdwn(email.message)
      .actions([
        actionButton(ButtonAction.CREATE_ENTRY, email.buttonText),
        linkButton(journalNewUrl, `Complete in Flint`),
      ]);

    if (githubIntegrationEnabled && !!user.githubLogin) {
      builder
        .divider()
        .mrkdwn('Generate an entry from your work in Github')
        .actions([
          actionButton(
            ButtonAction.SELECT_PULL_REQUESTS,
            'Select Pull Requests',
          ),
        ]);
    }

    return await this.userNotifications.send({
      recipient: user,
      slack: builder.getBlocks(),
      email,
      type: NotificationType.IMPACT_ENTRY_CREATE_REMINDER,
    });
  }

  async sendFeedbackRequest(
    user: IUser,
    impact: IImpact,
    taskToken: TaskToken,
  ) {
    const entryWebUrl = `${requestsJournalUrl}/${impact.token}`;
    const email: IEmailTemplateParams = {
      subject: `✍️ ${impact.user.name} would like to share their work and get your input`,
      message: `✍️ ${impact.user.name} would like to share their work and get your input:<br><br><strong>${impact.title}</strong>`,
      buttonText: `Give Feedback`,
      buttonLink: entryWebUrl,
    };
    const slack = renderEntryFeedbackRequest({
      taskToken,
      requestorName: impact.user.name,
      entryTitle: impact.title,
      entryDescription: impact.descriptionMarkdown,
      entryWebUrl,
    });
    await this.userNotifications.send({
      recipient: user,
      slack,
      email,
      type: NotificationType.IMPACT_ENTRY_FEEDBACK_REQUESTED,
    });
  }

  async sendSuggestion(suggestedEntry: ISuggestedEntry) {
    if (suggestedEntry.type === SuggestedEntryType.MANAGER_TEAM_ENTRY) {
      return;
    }

    const suggestorName = suggestedEntry.suggestor?.name ?? 'Flint';
    const suggestionWebUrl = `${journalUrl}/new?suggestion=${suggestedEntry.token}`;
    const email: IEmailTemplateParams = {
      subject: `✍️ ${suggestorName} is suggesting you add a journal entry`,
      message: `✍️ ${suggestorName} is suggesting you add a journal entry:<br><br><strong>${suggestedEntry.title}</strong>`,
      buttonText: `View in Flint`,
      buttonLink: suggestionWebUrl,
    };
    const messageBlocks = new BlockBuilder()
      .mrkdwn(
        `✍️ ${suggestorName} is suggesting you add a journal entry:\n*${suggestedEntry.title}*`,
      )
      .actions([
        actionButton(
          ButtonAction.CREATE_ENTRY,
          'Create Entry',
          suggestedEntry.token,
        ),
        linkButton(suggestionWebUrl),
      ])
      .getBlocks();

    await this.userNotifications.send({
      recipient: suggestedEntry.user,
      slack: messageBlocks,
      email,
      type: NotificationType.SUGGESTED_ENTRY,
    });
  }

  sendFeedbackRequestReminder(user: IUser, impact: IImpact) {
    const messageBlocks = createImpactNotificationBlocks(
      `:hourglass_flowing_sand: Reminder: ${impact.user.name} would like to share their work and get your input`,
      impact.title,
      `${requestsJournalUrl}/${impact.token}`,
    );

    return this.userNotifications.send({
      recipient: user,
      slack: messageBlocks,
      type: NotificationType.IMPACT_ENTRY_FEEDBACK_REQUESTED_REMINDER,
    });
  }

  async sendCreatedToManager(impact: IImpact) {
    if (!hasManager(impact.user)) {
      return;
    }
    const isManagerCollaborator = impact.collaborators?.some((collaborator) =>
      isManagerOf(impact.user, collaborator.token),
    );
    if (isManagerCollaborator) {
      return;
    }

    const manager = await this.usersService.getPrimaryManagerOf(impact.user);
    if (!manager.sendReportImpactCreatedNotifications) {
      return;
    }

    const entryWebUrl = teamJournalEntryUrl(impact.user.token, impact.token);
    const email: IEmailTemplateParams = {
      subject: `💡 ${impact.user.name} added a new entry in their journal`,
      message: `💡 ${impact.user.name} added a new entry in their journal:<br><br><strong>${impact.title}</strong>`,
      buttonText: `View in Flint`,
      buttonLink: entryWebUrl,
    };
    const messageBlocks = createImpactNotificationBlocks(
      `:bulb: ${impact.user.name} added a new entry in their journal:`,
      impact.title,
      entryWebUrl,
    );

    await this.userNotifications.send({
      recipient: manager,
      slack: messageBlocks,
      email,
      type: NotificationType.IMPACT_ENTRY_CREATED_MANAGER,
    });
  }

  async sendFeedbackReceived(impactToken: ImpactToken, giverName: string) {
    const impact = await this.getImpactEntry(impactToken);
    if (!impact.user.sendImpactFeedbackNotifications) {
      return;
    }

    const entryWebUrl = `${journalUrl}/${impactToken}`;
    const email: IEmailTemplateParams = {
      subject: `👀 ${giverName} shared some feedback on your journal entry`,
      message: `👀 ${giverName} shared some feedback on your journal entry:<br><br><strong>${impact.title}</strong>`,
      buttonText: `View in Flint`,
      buttonLink: entryWebUrl,
    };
    const messageBlocks = createImpactNotificationBlocks(
      `:eyes: ${giverName} shared some feedback on your journal entry:`,
      impact.title,
      entryWebUrl,
    );

    await this.userNotifications.send({
      recipient: impact.user,
      slack: messageBlocks,
      email,
      type: NotificationType.IMPACT_ENTRY_FEEDBACK_RECEIVED,
    });
  }

  async sendFeedbackReceivedToManager(
    impactToken: ImpactToken,
    giverName: string,
  ) {
    const { impact, manager } = await this.getImpactAndManager(impactToken);
    if (!manager?.sendReportImpactFeedbackNotifications) {
      return;
    }

    const entryWebUrl = teamJournalEntryUrl(impact.user.token, impact.token);
    const email: IEmailTemplateParams = {
      subject: `👀 ${impact.user.name} received feedback from ${giverName} on their journal entry `,
      message: `👀 ${impact.user.name} received feedback from ${giverName} on their journal entry:<br><br><strong>${impact.title}</strong>`,
      buttonText: `View in Flint`,
      buttonLink: entryWebUrl,
    };
    const messageBlocks = createImpactNotificationBlocks(
      `:eyes: ${impact.user.name} received feedback on their journal entry from ${giverName}:`,
      impact.title,
      entryWebUrl,
    );

    await this.userNotifications.send({
      recipient: manager,
      slack: messageBlocks,
      email,
      type: NotificationType.IMPACT_ENTRY_FEEDBACK_RECEIVED_MANAGER,
    });
  }

  async sendInactivityToManager(manager: IUser, inactiveReports: IUser[]) {
    const builder = new BlockBuilder();

    if (inactiveReports.length === 1) {
      builder
        .mrkdwn(
          `:rotating_light: It's been at least ${MANAGER_INACTIVITY_THRESHOLD_DAYS} days since ${inactiveReports[0].name} has added an entry to their journal. Encourage them to create entries for their recent work.`,
        )
        .actions([
          suggestEntryButton,
          linkButton(teamUserJournalUrl(inactiveReports[0].token)),
        ]);
    } else {
      builder
        .mrkdwn(
          `:rotating_light: It's been at least ${MANAGER_INACTIVITY_THRESHOLD_DAYS} days since some members of your team added entries to their journals. Encourage them to create entries for their recent work:`,
        )
        .list(inactiveReports.map((user) => user.name))
        .actions([suggestEntryButton, linkButton(teamMembersUrl)]);
    }

    return await this.userNotifications.send({
      recipient: manager,
      slack: builder.getBlocks(),
      type: NotificationType.IMPACT_ENTRY_MANAGER_INACTIVITY,
    });
  }

  async sendManagerWeeklySummary(
    manager: IUser,
    summary: IManagerImpactSummary,
  ) {
    // Only send a summary message if there's new metrics to share.
    if (summary.metrics.length === 0) {
      return null;
    }
    const messageBlocks = createManagerJournalNotificationBlocks(summary);

    return await this.userNotifications.send({
      recipient: manager,
      slack: messageBlocks,
      type: NotificationType.IMPACT_ENTRY_MANAGER_WEEKLY_SUMMARY,
    });
  }

  countBetween(from: Date, to: Date, organizationTokens?: OrganizationToken[]) {
    return this.impactEntries.count({
      where: {
        createdDate: Between(from, to),
        organizationToken: organizationTokens
          ? In(organizationTokens)
          : undefined,
      },
    });
  }

  private async getImpactAndManager(impactToken: ImpactToken) {
    const impact = await this.getImpactEntry(impactToken);
    const manager = await this.usersService.getPrimaryManagerOf(impact.user);
    return { impact, manager };
  }

  private getImpactEntry(token: ImpactToken) {
    return this.impactEntries.findOne({
      where: { token },
      relations: { user: true },
    });
  }
}

export const createManagerJournalNotificationBlocks = (
  summary: IManagerImpactSummary,
): KnownBlock[] => [
  {
    type: 'header',
    text: {
      type: 'plain_text',
      text: ':newspaper:  Flint Weekly Summary  :newspaper:',
    },
  },
  {
    type: 'context',
    elements: [
      {
        type: 'mrkdwn',
        text: formatDateRange(summary.fromDate, summary.toDate),
      },
    ],
  },
  {
    type: 'section',
    text: {
      type: 'mrkdwn',
      text: ' :eyes:  *NEW ACTIVITY*  :eyes:',
    },
  },
  {
    type: 'divider',
  },
  ...summary.metrics.flatMap((impactEntryMetrics) =>
    createManagerJournalEntryNotificationBlocks(impactEntryMetrics),
  ),
  ...createManagerJournalOverflowNotificationBlocks(summary),
  {
    type: 'divider',
  },
  {
    type: 'actions',
    elements: [
      {
        type: 'button',
        text: {
          type: 'plain_text',
          emoji: true,
          text: 'View in Flint',
        },
        url: encodeURI(teamMembersUrl),
      },
    ],
  },
];

export const createManagerJournalOverflowNotificationBlocks = (
  summary: IManagerImpactSummary,
): KnownBlock[] =>
  summary.overflowMetrics.overflowCount > 0
    ? [
        {
          type: 'context',
          elements: [
            {
              type: 'mrkdwn',
              text: `plus ${summary.overflowMetrics.overflowCount} more entr${
                summary.overflowMetrics.overflowCount != 1 ? 'ies' : 'y'
              } from ${formatNames(
                summary.overflowMetrics.overflowUsers.map((user) => user.name),
              )}`,
            },
          ],
        },
      ]
    : [];

const createManagerJournalEntryNotificationBlocks = ({
  impact,
  newImpactEntry,
  newFeedbackCount,
  newCommentCount,
}: IManagerImpactSummaryMetrics): KnownBlock[] => {
  return [
    {
      type: 'context',
      elements: [
        {
          type: 'image',
          image_url: impact.user.slackImageUrl,
          alt_text: impact.user.name,
        },
        {
          type: 'mrkdwn',
          text: `${impact.user.name}\n<${teamJournalEntryUrl(
            impact.user.token,
            impact.token,
          )}|${impact.title}>${
            newImpactEntry ? ' **NEW**' : ''
          }\n${formatInteractions(newFeedbackCount, newCommentCount)}`,
        },
      ],
    },
  ];
};

export const createImpactNotificationBlocks = (
  notificationText: string,
  impactEntryTitle: string,
  buttonUrl: string,
  buttonLabel?: string,
): KnownBlock[] => [
  {
    type: 'section',
    text: {
      type: 'mrkdwn',
      text: `${notificationText}\n*${impactEntryTitle}*`,
    },
  },
  {
    type: 'actions',
    elements: [
      {
        type: 'button',
        text: {
          type: 'plain_text',
          text: buttonLabel ?? 'View in Flint',
          emoji: true,
        },
        url: encodeURI(buttonUrl),
      },
    ],
  },
];

export function formatInteractions(
  feedbackReceived: number,
  commentsReceived: number,
): string {
  const stringParts = [];
  if (feedbackReceived > 0) {
    stringParts.push(
      `${feedbackReceived} new ${pluralize(
        'piece',
        feedbackReceived,
      )} of feedback`,
    );
  }
  if (commentsReceived > 0) {
    stringParts.push(
      `${commentsReceived} new ${pluralize('comment', commentsReceived)}`,
    );
  }
  return stringParts.join(', ');
}

export function formatNames(names: string[]): string {
  if (names.length == 1) {
    return names[0];
  }
  return `${names.slice(0, names.length - 1).join(', ')}${
    names.length > 2 ? ',' : ''
  } and ${names[names.length - 1]}`;
}

export function formatDateRange(fromDate: Date, toDate: Date): string {
  // If both dates are the same except for the day-of-month,
  // we only show a range on the day.
  if (
    fromDate.getMonth() == toDate.getMonth() &&
    fromDate.getFullYear() == toDate.getFullYear()
  ) {
    return format(fromDate, `MMM d'-${format(toDate, 'd')}' yyyy`);
  }

  // If the dates are not in the same month and year, then
  // we show the entirety of both dates.
  return `${format(fromDate, 'MMM d yyyy')} - ${format(toDate, 'MMM d yyyy')}`;
}
