import { OrganizationToken } from '@shared/types';

import { ChannelMessageElement } from '../messages/ChannelMessageElement';
import { ITicket } from '../tickets';

export interface IReportInputs {
  allMessages: ChannelMessageElement[];
  pullRequests: IPullRequest[];
}

export interface IBedrockUser {
  slackId: string;
}

export interface GenerateReportOpts extends IReportInputs {
  user: IBedrockUser;
  organizationToken: OrganizationToken;
  maxEntryCount: number;
  suggestedEntryCount: number;
  completeTickets: ITicket[];
  minimumRequiredMessagesPerReport: number;
}

export type IPullRequest = ISlackGithubPullRequest | IDirectGithubPullRequest;

export interface IBasePullRequest {
  type: PullRequestOriginType;
  // The slack id of the author.
  user?: string;
  title: string;
  url: string;
  description: string;
  mergedDate: Date;
  // A ts value associated with slack, or a synthetically generated one.
  ts: string;
}

export interface ISlackGithubPullRequest extends IBasePullRequest {
  type: PullRequestOriginType.GITHUB_SLACK;
}

export interface IDirectGithubPullRequest extends IBasePullRequest {
  type: PullRequestOriginType.GITHUB_DIRECT;
}

export enum PullRequestOriginType {
  GITHUB_SLACK = 'GITHUB_SLACK',
  GITHUB_DIRECT = 'GITHUB_DIRECT',
}
