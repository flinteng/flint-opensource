import { SlackAccessService } from '@backend/slack/slack_access.service';
import { Injectable } from '@nestjs/common';
import { OrganizationToken } from '@shared/types';

import { ChannelFetcher } from '../channels/ChannelFetcher';
import { ChannelMessageElement } from '../messages/ChannelMessageElement';
import { ITicket, TicketOrigin } from '../tickets';
import { toMessageReferences } from '../toMessageReferences';
import {
  IDirectGithubPullRequest,
  IPullRequest,
  PullRequestOriginType,
} from './GenerateReportOpts';

export enum SourceInfoType {
  DIRECT_JIRA = 'DIRECT_JIRA',
  DIRECT_GITHUB = 'DIRECT_GITHUB',
  SLACK = 'SLACK',
}

export type SourceInfo = IJiraSourceInfo | ISlackSourceInfo | IGithubSourceInfo;

export interface IGithubSourceInfo {
  type: SourceInfoType.DIRECT_GITHUB;
  id: string;
  link: string;
  date: Date;
}

export interface IJiraSourceInfo {
  type: SourceInfoType.DIRECT_JIRA;
  id: string;
  link: string;
  date: Date;
}

export interface ISlackSourceInfo {
  type: SourceInfoType.SLACK;
  id: string;
  permalink?: string;
  channel?: string;
  date: Date;
}

export interface IUnsourcedLike {
  ts?: string[];
}

export type Sourced<T extends IUnsourcedLike> = T & {
  sources: SourceInfo[];
};

@Injectable()
export class MessageSourcer {
  constructor(
    private readonly slackAccessService: SlackAccessService,
    private readonly channelFetcher: ChannelFetcher,
  ) {}

  async toSourced<T extends IUnsourcedLike>(
    organizationToken: OrganizationToken,
    unsourced: T,
    relevantMessages: ChannelMessageElement[],
    tickets: ITicket[],
    pullRequests: IPullRequest[],
  ): Promise<Sourced<T>> {
    const sources = await this.toSources(
      organizationToken,
      unsourced.ts,
      relevantMessages,
      tickets,
      pullRequests,
    );

    return {
      ...unsourced,
      sources,
    };
  }

  private async toSources(
    organizationToken: OrganizationToken,
    tses: string[],
    relevantMessages: ChannelMessageElement[],
    tickets: ITicket[],
    pullRequests: IPullRequest[],
  ): Promise<SourceInfo[]> {
    const slack = await this.slackAccessService.getSlackClient(
      organizationToken,
    );

    const ticketsByTs = new Map(
      tickets
        .filter((t) => t.origin === TicketOrigin.JIRA_DIRECT_INTEGRATION)
        .map((t): readonly [string, ITicket] => [t.ts, t]),
    );

    const jiraInfo: IJiraSourceInfo[] = [];
    for (const ts of tses) {
      const ticket = ticketsByTs.get(ts);
      if (!ticket?.ticketUrl) {
        continue;
      }
      jiraInfo.push({
        type: SourceInfoType.DIRECT_JIRA,
        id: ticket.ticketId,
        link: ticket.ticketUrl,
        date: ticket.doneDate ?? new Date(),
      });
    }

    const prsByTs = new Map(
      pullRequests
        .flatMap((pr): IDirectGithubPullRequest[] =>
          pr.type === PullRequestOriginType.GITHUB_DIRECT ? [pr] : [],
        )
        .map((pr): readonly [string, IDirectGithubPullRequest] => [pr.ts, pr]),
    );

    const githubInfo: IGithubSourceInfo[] = [];
    for (const ts of tses) {
      const pr = prsByTs.get(ts);
      if (!pr?.url) {
        continue;
      }
      githubInfo.push({
        id: pr.url,
        type: SourceInfoType.DIRECT_GITHUB,
        link: pr.url,
        date: pr.mergedDate,
      });
    }

    const realTses = tses.filter((ts) => !ticketsByTs.has(ts));
    const { filteredTs, referencedMessages } = toMessageReferences(
      realTses,
      relevantMessages,
    );

    const responsePromises = await Promise.allSettled(
      filteredTs.map((ts) => {
        const msg = referencedMessages[ts];
        return slack.chat.getPermalink({
          channel: msg.channel,
          message_ts: msg.ts,
        });
      }),
    );

    const allChannels = await this.channelFetcher.fetchAll(organizationToken);
    const slackInfo: ISlackSourceInfo[] = [];
    for (let i = 0; i < responsePromises.length; i++) {
      const ts = filteredTs[i];
      const response = responsePromises[i];
      if (response.status !== 'fulfilled') {
        continue;
      }
      if (response.value.ok && response.value.permalink) {
        const msg = referencedMessages[ts];
        const channel = allChannels[msg.channel];
        slackInfo.push({
          type: SourceInfoType.SLACK,
          id: ts,
          permalink: response.value.permalink,
          channel: channel.name,
          date: new Date(Math.floor(parseFloat(ts) * 1000)),
        });
      }
    }

    return [...jiraInfo, ...githubInfo, ...slackInfo];
  }
}
