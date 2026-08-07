import { ContextBlock, KnownBlock } from '@slack/types';

import { NameMapping } from './linear';
import { ChannelMessageElement } from './messages/ChannelMessageElement';
import { ITicket, TicketOrigin, TicketState } from './tickets';

const TICKET_STATE_CHANGE_REGEX =
  /(?<tag>@.+) transitioned (?<ticketId>[A-Z]+-[0-9]+) (?<ticketName>.+) from (?<oldState>.+) ⟶ (?<newState>.+)/;
const TICKET_FIELDS_REGEX = /(?<fieldName>.+):\s+\*(?<fieldValue>.+)\*/;

export const parseJiraTicketStateChanged = (
  mapping: NameMapping,
  message: ChannelMessageElement,
): ITicket | undefined => {
  if (!message.bot_id || !message.text) {
    return undefined;
  }
  // The first block has the state transition and information about the ticket.
  // Therefore, we should always expect this block to exist if the jira integration is set up correctly.
  if (!message.blocks || message.blocks?.[0]?.type !== 'section') {
    return undefined;
  }

  // Slack types provided by the library web api are slightly incorrect, so we specify the type we expect.
  const blocks: KnownBlock[] = message.blocks as KnownBlock[];
  const ticketFields = parseTicketFields(blocks);
  const assigneeSlackId = ticketFields?.assignee
    ? mapping[ticketFields.assignee.toLowerCase()]
    : null;

  const matched = message.text.match(TICKET_STATE_CHANGE_REGEX);
  if (!matched) {
    return undefined;
  }
  const ticketId = matched.groups.ticketId;
  const newState = matched.groups.newState;
  const ticketName = matched.groups.ticketName;

  return {
    origin: TicketOrigin.JIRA_SLACK_INTEGRATION,
    ts: message.ts,
    ticketId,
    ticketName,
    assigneeSlackId,
    assigneeName: ticketFields?.assignee,
    state: toTypedTicketState(newState),
  };
};

interface ITicketFields {
  assignee?: string;
}
const parseTicketFields = (blocks: KnownBlock[]): ITicketFields | undefined => {
  for (const block of blocks.filter((b) => b.type === 'context')) {
    const rawTextFields = (block as ContextBlock).elements
      ?.map((acc) => {
        if (acc.type !== 'mrkdwn') {
          return undefined;
        }
        return acc.text;
      })
      .filter((s) => !!s);
    const ticketFields = parseContextBlockTicketFields(rawTextFields);
    if (ticketFields) {
      return ticketFields;
    }
  }
};

const parseContextBlockTicketFields = (
  rawFieldText: string[],
): ITicketFields | undefined => {
  const fields: ITicketFields = {};
  for (const text of rawFieldText) {
    const matched = text.match(TICKET_FIELDS_REGEX);
    if (!matched) {
      continue;
    }
    const fieldName = matched.groups?.fieldName?.toLowerCase();
    const fieldValue = matched.groups?.fieldValue;

    if (!fieldName || !fieldValue) {
      throw new Error('Failed to parse ticket fields.');
    }
    if (fieldName === 'assignee') {
      fields.assignee = fieldValue;
    }
  }

  if (Object.keys(fields).length === 0) {
    return undefined;
  }
  return fields;
};

const toTypedTicketState = (rawState?: string): TicketState => {
  if (!rawState) {
    return TicketState.INTERNAL_UNKNOWN;
  }
  switch (rawState?.toLowerCase()) {
    case 'done':
      return TicketState.DONE;
    case 'backlog':
      return TicketState.BACKLOG;
    case 'todo':
      return TicketState.ACTIVE_BACKLOG;
    case 'in review':
      return TicketState.IN_PROGRESS;
    default:
      return TicketState.INTERNAL_FAILED_TO_PARSE;
  }
};
