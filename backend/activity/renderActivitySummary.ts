import { markdownBlock } from '@backend/slack/blocks';
import { IGoal } from '@shared/goals';
import { mapByToken } from '@shared/mapByToken';
import {
  IActionItem,
  IAgendaItem,
  IOneOnOneRelationship,
  isActionItemToken,
  isAgendaItemToken,
  oneOnOneUrl,
} from '@shared/one-on-one';
import { IUser } from '@shared/types';
import { KnownBlock } from '@slack/types';
import pluralize from 'pluralize';

import { GoalActivitySummary } from './summarizeGoalActivity';
import {
  ItemActivity,
  OneOnOneActivitySummary,
} from './summarizeOneOnOneActivity';

export const renderGoalActivitySummary = (
  goal: IGoal,
  activitySummary: GoalActivitySummary,
): { slack: KnownBlock; email: string } => {
  const goalLink = `${process.env.FLINT_WEB_URL}/goals/${goal.token}`;
  const updates: string[] = [];
  if (activitySummary.created) {
    updates.push('New');
  } else {
    if (activitySummary.statusUpdated) {
      updates.push('Status updated');
    }
    if (activitySummary.contentUpdated) {
      updates.push('Content updated');
    }
    if (activitySummary.dueDateUpdated) {
      updates.push('Due date updated');
    }
    if (activitySummary.commentsAdded > 0) {
      updates.push(
        `${activitySummary.commentsAdded} ${pluralize(
          'comment',
          activitySummary.commentsAdded,
        )} added`,
      );
    }
  }

  return {
    slack: markdownBlock(
      `*<${goalLink}|${goal.title}>*\n${updates.join(', ')}`,
    ),
    email: `${renderLink(goal.title, goalLink, { bold: true })}${renderText(
      updates.join(', '),
    )}</span>`,
  };
};

export const renderOneOnOneActivitySummary = (
  currentUser: IUser,
  relationship: IOneOnOneRelationship,
  activitySummary: OneOnOneActivitySummary,
  agendaItems: IAgendaItem[],
  actionItems: IActionItem[],
): { slack: KnownBlock; email: string } => {
  const agendaItemMap = mapByToken(agendaItems);
  const actionItemMap = mapByToken(actionItems);
  const otherUser =
    relationship.counterpartUserToken === currentUser.token
      ? relationship.ownerUser
      : relationship.counterpartUser;
  const link = `${process.env.FLINT_WEB_URL}${oneOnOneUrl(
    relationship.ownerUserToken,
    relationship.counterpartUserToken,
  )}`;
  const updates: string[] = [];
  if (activitySummary.sharedNotesUpdated) {
    updates.push('Updated their Shared Notes');
  }
  for (const itemToken of Object.keys(activitySummary.itemUpdates)) {
    const itemCopy = isAgendaItemToken(itemToken)
      ? 'agenda item'
      : 'action item';
    const item = isAgendaItemToken(itemToken)
      ? agendaItemMap.get(itemToken)
      : isActionItemToken(itemToken)
      ? actionItemMap.get(itemToken)
      : null;
    if (!item) {
      continue;
    }

    const itemActivity: ItemActivity = activitySummary.itemUpdates[itemToken];
    if (itemActivity.created) {
      updates.push(`Added ${itemCopy}: ${item.text}`);
    }
    if (itemActivity.notes) {
      updates.push(`Added notes to ${itemCopy}: ${item.text}`);
    }
    if (itemActivity.completed) {
      updates.push(`Resolved ${itemCopy}: ${item.text}`);
    }
  }

  const updatesMarkdown = updates.map((update) => `• ${update}`).join('\n');
  return {
    slack: markdownBlock(
      `*${otherUser.name} updated your <${link}|1-on-1>:*\n${updatesMarkdown}`,
    ),
    email: [
      renderText(
        `${otherUser.name} updated your <a clicktracking="off" href="${link}" target="_blank")>1-on-1</a>:`,
        { bold: true },
      ),
      renderList(updates),
    ].join(''),
  };
};

interface ITextStyles {
  bold?: boolean;
  header?: boolean;
}
const textStyles = (styles: ITextStyles = {}) => `
      margin-bottom: 0;
      margin-bottom: 0;
      font-family: BlinkMacSystemFont,
        Segoe UI, Helvetica Neue, Arial,
        sans-serif, 'Poppins';
      line-height: 24px;
      font-weight: ${styles.bold ? 500 : 400};
      font-style: normal;
      font-size: ${styles.header ? 18 : 15}px;
      text-decoration: none;
      direction: ltr;
      color: #333;
      mso-line-height-rule: exactly;
      mso-text-raise: 8px;
`;
export const renderText = (text: string, styles?: ITextStyles) =>
  `<p style="${textStyles(styles)}">${text}</p>`;
export const NEW_LINE = renderText('<br>');
export const renderList = (listItems: string[]) => {
  return `<ul style="padding:0px 0px 0px 24px;margin:0;">
    ${listItems.map(
      (item) => `<li style="padding:0px;margin:0;${textStyles()}">${item}</li>`,
    )}
  </ul>`;
};
// TODO figure out why clicking tracking is broken and links to broken page http://url851.flint.cc/ls/click?upn=u001.4qMlZkuxfXXcUy....
// and potentially remove clicktracking=off
const renderLink = (text: string, url: string, styles?: ITextStyles) => `<a
  clicktracking="off"
  href="${url}"
  style="
    display: block;
    ${textStyles(styles)}
  "
  target="_blank"
  >${text}</a
  >`;
