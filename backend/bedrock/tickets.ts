import { Attachment } from '@slack/web-api/dist/response/ConversationsHistoryResponse';

export enum TicketState {
  // Couldn't map to a known state.
  INTERNAL_FAILED_TO_PARSE = 'INTERNAL_FAILED_TO_PARSE',
  // State information not known.
  INTERNAL_UNKNOWN = 'INTERNAL_UNKNOWN',
  // A new ticket created, but not necessarily one being done.
  // `Backlog` in Linear.
  BACKLOG = 'BACKLOG',
  // A ticket in a sprint backlog, `Todo` in linear
  ACTIVE_BACKLOG = 'ACTIVE_BACKLOG',
  IN_PROGRESS = 'IN_PROGRESS',
  DONE = 'DONE',
}

export enum TicketOrigin {
  LINEAR_SLACK_INTEGRATION = 'LINEAR_SLACK_INTEGRATION',
  JIRA_SLACK_INTEGRATION = 'JIRA_SLACK_INTEGRATION',
  JIRA_DIRECT_INTEGRATION = 'JIRA_DIRECT_INTEGRATION',
}

export interface ITicket {
  ts: string;
  attachment?: Attachment;
  creatorSlackId?: string;
  assigneeSlackId?: string;
  // The name of the assignee in the ticket system.
  assigneeName?: string;
  ticketId: string;
  ticketName: string;
  state: TicketState; // TODO: In future, track state changes instead of final state?
  origin: TicketOrigin;
  // The date the ticket changed to a 'done' state.
  doneDate?: Date;
  // A direct link to the ticket if available.
  // As of 2024-12-10, We only use the `ticketUrl` when sourcing messages from the direct JIRA integration.
  // The link could be found when parsing jira/linear tickets, but we `MessageSourcer` filters to
  // `TicketOrigin.JIRA_DIRECT_INTEGRATION` before using this URL.
  ticketUrl?: string;
}
