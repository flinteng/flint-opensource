import { ContextBlock, KnownBlock } from '@slack/types';

import { ChannelMessageElement } from './messages/ChannelMessageElement';
import { findSlackMarkdownLinks } from './messages/slackMarkdownToText';
import { ITicket, TicketOrigin, TicketState } from './tickets';

const TICKET_CREATED_REGEX = /(?<fullName>.+) created an issue in .+/;
const TICKET_STATE_CHANGE_REGEX =
  /(?<fullName>.+) changed issue status to (?<state>.+) in .+/;
const TICKET_FIELDS_REGEX = /\*(?<fieldName>.+)\*\s+(?<fieldValue>.+)/;
const TICKET_TITLE_REGEX = /(?<ticketId>[A-Z]+-[0-9]+)\s+(?<ticketTitle>.+)/;

// A raw full name (lowercase) to slack id.
export type NameMapping = Record<string, string>;

export const parseLinearTicketStateChanged = (
  mapping: NameMapping,
  message: ChannelMessageElement,
): ITicket | undefined => {
  if (message.subtype !== 'bot_message') {
    return undefined;
  }
  const matched = message.text.match(TICKET_STATE_CHANGE_REGEX);
  if (!matched) {
    return undefined;
  }
  const newState = matched?.groups?.state;

  let ticket: ITicket | undefined;
  try {
    ticket = parseTicketAttachment(mapping, message);
  } catch (error) {
    return undefined;
  }

  if (!ticket) {
    return undefined;
  }

  return {
    ...ticket,
    state: toTypedTicketState(newState),
  };
};

export const parseLinearTicketCreated = (
  mapping: NameMapping,
  message: ChannelMessageElement,
): ITicket | undefined => {
  if (message.subtype !== 'bot_message') {
    return undefined;
  }
  const matched = message.text.match(TICKET_CREATED_REGEX);
  if (!matched) {
    return undefined;
  }

  const parsedTicket = parseTicketAttachment(mapping, message);

  return parsedTicket;
};

const parseTicketAttachment = (
  mapping: NameMapping,
  message: ChannelMessageElement,
): ITicket | undefined => {
  if (!message.attachments || message.attachments.length !== 1) {
    return undefined;
  }
  const attachment = message.attachments[0];
  if (!attachment.blocks) {
    return undefined;
  }

  const blocks = attachment.blocks;
  const titleBlock = blocks[0];
  const titleMarkdown = titleBlock.text.text;
  const titleLink = findSlackMarkdownLinks(titleMarkdown)[0];
  const { ticketId, ticketName } = parseTitleText(titleLink.text);
  // Slack types seem to be slightly wrong, so we have to cast.
  const ticketFields = parseTicketFields(blocks as KnownBlock[]);

  const state = toTypedTicketState(ticketFields?.state);
  const slackId = ticketFields?.assignee
    ? mapping[ticketFields.assignee.toLowerCase()]
    : null;

  return {
    origin: TicketOrigin.LINEAR_SLACK_INTEGRATION,
    assigneeSlackId: slackId,
    assigneeName: ticketFields?.assignee,
    ts: message.ts,
    attachment,
    ticketId,
    ticketName,
    state,
  };
};

const parseTitleText = (
  titleText: string,
): { ticketId: string; ticketName: string } => {
  const matched = titleText.match(TICKET_TITLE_REGEX);
  if (!matched) {
    throw new Error('Failed to parse ticket');
  }
  const ticketId = matched.groups?.ticketId;
  const ticketName = matched.groups?.ticketTitle;
  return { ticketId, ticketName };
};

const toTypedTicketState = (rawState?: string): TicketState => {
  if (!rawState) {
    return TicketState.INTERNAL_UNKNOWN;
  }
  switch (rawState?.toLowerCase()) {
    // It seems we never see a state of 'done' in a slack `Attachment` from Linear
    // since changing to the done has its own message that does not include the `state`.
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

interface ITicketFields {
  state?: string;
  priority?: string;
  assignee?: string;
  project?: string;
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
  return undefined;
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
    if (fieldName === 'state') {
      fields.state = fieldValue;
    } else if (fieldName === 'priority') {
      fields.priority = fieldValue;
    } else if (fieldName === 'assignee') {
      fields.assignee = fieldValue;
    } else if (fieldName === 'project') {
      fields.project = fieldValue;
    }
  }
  if (Object.keys(fields).length === 0) {
    return undefined;
  }
  return fields;
};
