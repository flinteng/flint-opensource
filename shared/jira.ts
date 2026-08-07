import { IJiraDocument } from '@backend/jira/client/jira-document';

import { IUser } from './types';

export type JiraAccessToken = `ja_${string}`;

export interface GetJiraAccessResponse {
  link?: {
    token: JiraAccessToken;
    linkedAt: Date;
    linkedBy: IUser;
  };
}
export interface IAccessibleResource {
  id: string;
  name: string;
  url: string;
  scopes: string[];
}

export interface IJiraDebugInfo {
  ticketCount: number;
  startDate: Date;
  endDate: Date;
  ticketStatesSeen: string[];
  assigneeEmailsSeen: string[];
  randomTickets: ISearchJqlIssue[];
}

export interface ISearchJqlIssue {
  fields: ISearchJqlIssueFields;
  // ex: PROJ-1234
  key: string;
  // A permalink to the issue constructed by JiraClient.
  permalink: string;
}

export interface ISearchJqlIssueFields {
  // Ticket title.
  summary: string;
  description: string | IJiraDocument;
  project: Array<{
    // The prefix of the ticket ex PROJ-1234 => PROJ
    key: string;
    name: string;
  }>;
  // JSON date string.
  resolutiondate: string;
  assignee: IAssigneeField;
  resolution: IResolutionField;
  status: IStatusField;
  parent: IParentField;
}

export interface IParentField {
  id: string;
  // ex: PROJ-1234
  key: string;
  fields: {
    // Ticket Title
    summary: string;
    description: string;
    status: IStatusField;
  };
}

export interface IResolutionField {
  id: string;
  description: string;
  name: string;
}

export interface IStatusField {
  name: string;
  id: string;
  statusCategory: {
    id: number;
    key: string;
    colorName: string;
    name: string;
  };
}

export interface IAssigneeField {
  accountId: string;
  emailAddress: string;
  displayName: string;
}
