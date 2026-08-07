import { BlockBuilder, linkButton } from '@backend/slack/blocks';
import { IUserNotificationContent } from '@backend/user-notifications/user-notifications.service';
import { UserToken } from '@shared/types';

export const renderOnboardingNotification = (
  organizationName: string,
  oneOnOneScheduled: boolean,
  reportToken: UserToken,
  managerToken: UserToken | null,
): IUserNotificationContent => {
  if (!managerToken) {
    const builder = new BlockBuilder()
      .mrkdwn(
        `${organizationName} has enabled alignment indicators to support you. These indicators ensure you are capturing at least one accomplishment each week in Flint. If you begin to fall out of alignment, Flint will notify you and provide a simple action to get back on track.`,
      )
      .mrkdwn(
        'Create a Journal entry about a recent accomplishment to get started.',
      )
      .actions([
        linkButton(
          `${process.env.FLINT_WEB_URL}/journal/new`,
          'Create an entry',
        ),
      ]);

    return { slack: builder.getBlocks() };
  }

  const builder = new BlockBuilder()
    .mrkdwn(
      `${organizationName} has enabled alignment indicators to support you and your manager. These indicators ensure you are having regular 1-on-1 meetings and are capturing at least one accomplishment each week in Flint. If you begin to fall out of alignment, Flint will notify you and provide a simple action to get back on track.`,
    )
    .mrkdwn(
      oneOnOneScheduled
        ? 'Step 1: Your 1-on-1 is already scheduled. This step is complete.'
        : 'Step 1: Get started by setting up your 1-on-1 with your manager.',
    )
    .actions([
      linkButton(
        `${process.env.FLINT_WEB_URL}/1on1s/${managerToken}/${reportToken}`,
        oneOnOneScheduled ? `View 1-on-1` : 'Schedule 1-on-1',
      ),
    ])
    .mrkdwn(
      'Step 2: Create a Journal entry about a recent accomplishment to discuss in your 1-on-1.',
    )
    .actions([
      linkButton(`${process.env.FLINT_WEB_URL}/journal/new`, 'Create an entry'),
    ]);

  const blocks = builder.getBlocks();
  return {
    slack: blocks,
  };
};

export const renderEnrolledManagerOnboardingNotification = (
  organizationName: string,
  oneOnOnesScheduled: boolean,
): IUserNotificationContent => {
  const builder = new BlockBuilder()
    .mrkdwn(
      `${organizationName} has enabled alignment indicators to support you and your team. These indicators help you facilitate regular 1-on-1 meetings and prompt team members to capture at least one accomplishment each week in Flint. If team members begin to fall out of alignment, Flint will notify them and provide a simple action to get back on track.`,
    )
    .mrkdwn(
      oneOnOnesScheduled
        ? `Step 1: Your 1-on-1s are already scheduled. This step is complete.`
        : `Step 1: Get started by setting up 1-on-1s with your team members and your manager.`,
    )
    .actions([
      linkButton(
        `${process.env.FLINT_WEB_URL}/1on1s`,
        oneOnOnesScheduled ? 'View 1-on-1s' : 'Schedule 1-on-1s',
      ),
    ])
    .mrkdwn(
      `Step 2: Create a Journal entry about a recent accomplishment to discuss in your 1-on-1 with your manager.`,
    )
    .actions([
      linkButton(`${process.env.FLINT_WEB_URL}/journal/new`, 'Create an entry'),
    ]);

  const blocks = builder.getBlocks();
  return {
    slack: blocks,
  };
};

export const renderManagerOnboardingNotification = (
  organizationName: string,
  oneOnOnesScheduled: boolean,
): IUserNotificationContent => {
  const builder = new BlockBuilder()
    .mrkdwn(
      `${organizationName} has enabled alignment indicators to support you and your team. These indicators help you facilitate regular 1-on-1 meetings and prompt team members to capture at least one accomplishment each week in Flint. If team members begin to fall out of alignment, Flint will notify them and provide a simple action to get back on track.`,
    )
    .mrkdwn(
      oneOnOnesScheduled
        ? `Step 1: Your 1-on-1s are already scheduled. This step is complete.`
        : `Step 1: Get started by setting up 1-on-1s with your team members.`,
    )
    .actions([
      linkButton(
        `${process.env.FLINT_WEB_URL}/1on1s`,
        oneOnOnesScheduled ? 'View 1-on-1s' : 'Schedule 1-on-1s',
      ),
    ])
    .mrkdwn(
      `Step 2: Create a Journal entry about a recent accomplishment to discuss in your 1-on-1 with your manager.`,
    )
    .actions([
      linkButton(`${process.env.FLINT_WEB_URL}/journal/new`, 'Create an entry'),
    ]);

  const blocks = builder.getBlocks();
  return {
    slack: blocks,
  };
};
