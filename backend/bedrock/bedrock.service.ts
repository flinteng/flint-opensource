import { FeaturesService } from '@backend/features/features.service';
import { GithubService } from '@backend/github/github.service';
import { UsersService } from '@backend/users/users.service';
import { Injectable, Logger } from '@nestjs/common';
import {
  BedrockConfigDebugReport,
  BedrockConfigDebugReportVersion,
  BedrockConfigDebugUserValues,
  BedrockReportType,
  IConfigMatches,
} from '@shared/bedrock';
import { exhaustiveCheck } from '@shared/exhaustiveCheck';
import { Feature } from '@shared/features';
import { IUser, OrganizationToken, UserToken } from '@shared/types';
import { groupBy, uniqBy } from 'lodash';
import randomstring from 'randomstring';

import { IBedrockReport } from './IBedrockReport';
import { SyntheticTsGenerator } from './SyntheticTsGenerator';
import { TicketFetcher } from './TicketFetcher';
import { TicketParser } from './TicketParser';
import { BedrockConfigurationService } from './configuration/bedrock-configuration.service';
import { BasicWorkReportGenerator } from './generators/BasicWorkReportGenerator';
import { ExplicitUserIdWorkReportGenerator } from './generators/ExplicitUserIdWorkReportGenerator';
import {
  GenerateReportOpts,
  IPullRequest,
  PullRequestOriginType,
} from './generators/GenerateReportOpts';
import { GroupedPullRequestsWorkReportGenerator } from './generators/GroupedPullRequestsWorkReportGenerator';
import { SyntheticPrAndTicketReportGenerator } from './generators/SyntheticPrAndTicketWorkReportGenerator';
import { SyntheticPrAndTicketReportGeneratorV2 } from './generators/SyntheticPrAndTicketWorkReportGeneratorV2';
import { SyntheticPullRequestsWorkReportGenerator } from './generators/SyntheticPullRequestsWorkReportGenerator';
import { WithMessageWorkReportGenerator } from './generators/WithMessageWorkReportGenerator';
import { ChannelMessageElement } from './messages/ChannelMessageElement';
import { SlackMessageLoader } from './messages/SlackMessageLoader';
import { onlyAdjacentMessages } from './messages/onlyAdjacentMessages';
import {
  GitHubMapping,
  ParsedGitHubPullRequest,
  parseGitHubMessage,
} from './messages/parseGitHubMessage';
import { ReportResponse } from './reports/IReportResponse';
import { TicketOrigin, TicketState } from './tickets';

@Injectable()
export class BedrockService {
  private readonly logger = new Logger(BedrockService.name);
  constructor(
    private readonly slackMessageLoader: SlackMessageLoader,
    private readonly basicWorkReportGenerator: BasicWorkReportGenerator,
    private readonly withMessageWorkReportGenerator: WithMessageWorkReportGenerator,
    private readonly syntheticPullRequestsWorkReportGenerator: SyntheticPullRequestsWorkReportGenerator,
    private readonly groupedPullRequestsWorkReportGenerator: GroupedPullRequestsWorkReportGenerator,
    private readonly explicitUserIdWorkReportGenerator: ExplicitUserIdWorkReportGenerator,
    private readonly syntheticPrAndTicketWorkReportGenerator: SyntheticPrAndTicketReportGenerator,
    private readonly syntheticPrAndTicketWorkReportGeneratorV2: SyntheticPrAndTicketReportGeneratorV2,
    private readonly usersService: UsersService,
    private readonly bedrockConfigurationService: BedrockConfigurationService,
    private readonly ticketParser: TicketParser,
    private readonly ticketFetcher: TicketFetcher,
    private readonly featuresService: FeaturesService,
    private readonly githubService: GithubService,
  ) {}

  async createDebugReport(
    organizationToken: OrganizationToken,
    startDate: Date,
    endDate: Date,
  ): Promise<BedrockConfigDebugReport> {
    const oldest = `${startDate.getTime() / 1000}`;
    const latest = `${endDate.getTime() / 1000}`;

    const config =
      await this.bedrockConfigurationService.getOrCreateConfiguration(
        organizationToken,
      );

    const enrollments = await this.bedrockConfigurationService.getEnrolledUsers(
      organizationToken,
    );

    const users = enrollments.map((enrollment) => enrollment.user);
    const userValues = enrollments.map(
      (enrollment): BedrockConfigDebugUserValues => ({
        token: enrollment.user.token,
        name: enrollment.user.name,
        linearName: enrollment.linearName,
        jiraName: enrollment.jiraName,
        githubUser: enrollment.user.githubLogin,
      }),
    );

    const allMessages: ChannelMessageElement[] = [];
    for (const channelId of config.channelIds) {
      const messages = await this.slackMessageLoader.loadMessages(
        channelId,
        organizationToken,
        oldest,
        latest,
      );
      allMessages.push(...messages);
    }

    const github = toGithubMapping(users);
    const parsedPullRequests = allMessages
      .map((message) => {
        return parseGitHubMessage(github, message);
      })
      .filter((pr: ParsedGitHubPullRequest | undefined) => !!pr);

    const prsByGithubUser = groupBy(
      parsedPullRequests,
      (pr) => pr.githubUsername,
    );

    const parsedTickets = await this.ticketParser.parseTickets({
      organizationToken,
      allUsers: users,
      allMessages,
      fetchedJiraTickets: [],
    });
    const assignedTickets = parsedTickets.filter((t) => !!t.assigneeName);
    const ticketsByLinearName = groupBy(
      assignedTickets.filter(
        (t) => t.origin === TicketOrigin.LINEAR_SLACK_INTEGRATION,
      ),
      (ticket) => ticket.assigneeName.toLowerCase(),
    );
    const ticketsByJiraName = groupBy(
      assignedTickets.filter(
        (t) => t.origin === TicketOrigin.JIRA_SLACK_INTEGRATION,
      ),
      (ticket) => ticket.assigneeName.toLowerCase(),
    );

    const matches: Record<UserToken, IConfigMatches> = {};
    for (const user of userValues) {
      const match: IConfigMatches = {
        linear:
          !!ticketsByLinearName[(user.linearName ?? user.name).toLowerCase()],
        jira: !!ticketsByJiraName[(user.jiraName ?? user.name).toLowerCase()],
        github: !!user.githubUser && !!prsByGithubUser[user.githubUser],
      };
      matches[user.token] = match;
    }

    const knownLinearNames = new Set(
      userValues.map((u) => (u.linearName ?? u.name).toLowerCase()),
    );
    const knownJiraNames = new Set(
      userValues.map((u) => (u.jiraName ?? u.name).toLowerCase()),
    );
    const knownGithubUsers = new Set(
      userValues.map((u) => u.githubUser).filter((gh) => !!gh),
    );

    const unknownJiraNames = Object.keys(ticketsByJiraName).filter(
      (jiraName) => !knownJiraNames.has(jiraName),
    );
    const unknownLinearNames = Object.keys(ticketsByLinearName).filter(
      (linearName) => !knownLinearNames.has(linearName),
    );
    const unknownGithubUsers = Object.keys(prsByGithubUser).filter(
      (githubUser) => !knownGithubUsers.has(githubUser),
    );

    const report: BedrockConfigDebugReport = {
      version: BedrockConfigDebugReportVersion.VERSION_0,
      users: userValues,
      matches,
      unknownJiraNames,
      unknownLinearNames,
      unknownGithubUsers,
    };

    return report;
  }

  /**
   *
   * @param organizationToken
   * @param oldest unix time in seconds
   * @param latest unix time in seconds
   * @param userTokens All users within the organization to generate a report for.
   */
  async generateSummariesOfWork({
    organizationToken,
    startDate,
    endDate,
    userTokens,
    maxEntryCount,
    suggestedEntryCount,
    adjacentMessageCount,
    type,
    minimumRequiredMessagesPerReport,
  }: {
    organizationToken: OrganizationToken;
    startDate: Date;
    endDate: Date;
    userTokens: UserToken[];
    maxEntryCount: number;
    suggestedEntryCount: number;
    adjacentMessageCount: number;
    type: BedrockReportType;
    minimumRequiredMessagesPerReport?: number;
  }): Promise<ISummaryOfWork[]> {
    const oldest = `${startDate.getTime() / 1000}`;
    const latest = `${endDate.getTime() / 1000}`;

    const users = await this.usersService.getOrganizationUsers(
      userTokens,
      organizationToken,
    );

    const config =
      await this.bedrockConfigurationService.getOrCreateConfiguration(
        organizationToken,
      );
    const github = toGithubMapping(users);

    const allMessages: ChannelMessageElement[] = [];
    for (const channelId of config.channelIds) {
      const messages = await this.slackMessageLoader.loadMessages(
        channelId,
        organizationToken,
        oldest,
        latest,
      );
      allMessages.push(...messages);
    }

    const tsGenerator = new SyntheticTsGenerator(startDate);

    const parsedPullRequests = allMessages
      .map((message) => {
        return parseGitHubMessage(github, message);
      })
      .filter((pr: ParsedGitHubPullRequest | undefined) => !!pr);

    const directGithubIntegrationEnabled =
      await this.featuresService.booleanValue(
        Feature.ENABLE_BEDROCK_DIRECT_GITHUB_INTEGRATION,
        organizationToken,
      );
    const fetchedPullRequests = directGithubIntegrationEnabled
      ? await this.githubService.findPullRequests(
          organizationToken,
          [...github.keys()],
          startDate,
          endDate,
        )
      : [];

    const allPullRequests: IPullRequest[] = uniqBy(
      [
        ...fetchedPullRequests.map(
          (pr): IPullRequest => ({
            type: PullRequestOriginType.GITHUB_DIRECT,
            url: pr.url,
            ts: tsGenerator.next(),
            user: github.get(pr.userLogin.toLowerCase()),
            title: pr.title,
            description: pr.description,
            mergedDate: pr.mergedDate,
          }),
        ),
        ...parsedPullRequests.map(
          (pr): IPullRequest => ({
            type: PullRequestOriginType.GITHUB_SLACK,
            url: pr.url,
            ts: pr.ts,
            user: pr.user,
            title: pr.title,
            description: pr.description,
            // We only parse merged PR slack messages, so we can use the message ts to get to the date.
            mergedDate: new Date(Math.floor(parseFloat(pr.ts) * 1000)),
          }),
        ),
      ],
      (pr) => pr.url,
    );

    const bedrockJiraDirectIntegrationEnabled =
      await this.featuresService.booleanValue(
        Feature.ENABLE_BEDROCK_DIRECT_JIRA_INTEGRATION,
        organizationToken,
      );
    const fetchedJiraTickets = bedrockJiraDirectIntegrationEnabled
      ? await this.ticketFetcher.fetchJiraTickets(
          organizationToken,
          users,
          startDate,
          endDate,
          () => tsGenerator.next(),
        )
      : [];
    const parsedTickets = await this.ticketParser.parseTickets({
      organizationToken,
      fetchedJiraTickets,
      allUsers: users,
      allMessages,
    });
    const summaries: ISummaryOfWork[] = [];

    const randomId = randomstring.generate(8);
    this.logger.log(`[${randomId}] Generate batch of reports (${type})`);
    for (let i = 0; i < users.length; i++) {
      const user = users[i];
      this.logger.log(`[${randomId}] Preparing report for ${user.token}`);

      const slackId = user.slackId;

      const relevantMessages = onlyAdjacentMessages(
        github,
        slackId,
        adjacentMessageCount,
        allMessages,
      );

      const relevantPullRequests = allPullRequests.filter(
        (pr) => pr.user === slackId,
      );
      const completeTickets = parsedTickets.filter(
        (ticket) =>
          ticket.assigneeSlackId === slackId &&
          ticket.state === TicketState.DONE,
      );
      const opts: GenerateReportOpts = {
        user: {
          slackId: user.slackId,
        },
        organizationToken,
        allMessages: relevantMessages,
        pullRequests: relevantPullRequests,
        completeTickets,
        maxEntryCount,
        suggestedEntryCount,
        minimumRequiredMessagesPerReport:
          minimumRequiredMessagesPerReport ?? -1,
      };

      let response: ReportResponse<IBedrockReport> | undefined;
      if (type === BedrockReportType.BASIC) {
        response = await this.basicWorkReportGenerator.generate(opts);
      } else if (type === BedrockReportType.WITH_MESSAGE) {
        response = await this.withMessageWorkReportGenerator.generate(opts);
      } else if (type === BedrockReportType.SYNTHETIC_PULL_REQUESTS) {
        response = await this.syntheticPullRequestsWorkReportGenerator.generate(
          opts,
        );
      } else if (type === BedrockReportType.GROUPED_PULL_REQUESTS) {
        response = await this.groupedPullRequestsWorkReportGenerator.generate(
          opts,
        );
      } else if (type === BedrockReportType.EXPLICIT_USER_ID) {
        response = await this.explicitUserIdWorkReportGenerator.generate(opts);
      } else if (type === BedrockReportType.SYNTHETIC_PR_AND_TICKET) {
        response = await this.syntheticPrAndTicketWorkReportGenerator.generate(
          opts,
        );
      } else if (type === BedrockReportType.SYNTHETIC_PR_AND_TICKET_V2) {
        response =
          await this.syntheticPrAndTicketWorkReportGeneratorV2.generate(opts);
      } else {
        exhaustiveCheck(type);
        throw new Error(`Unhandled report type: ${type}`);
      }

      summaries.push({ user, response });
      const progress = `${i + 1} / ${users.length}`;
      this.logger.log(
        `[${randomId}] Completed report (${progress}) for ${user.token}`,
      );
    }

    return summaries;
  }
}

export interface ISummaryOfWork {
  user: IUser;
  response: ReportResponse<IBedrockReport>;
}

const toGithubMapping = (users: IUser[]): GitHubMapping => {
  return new Map(
    users
      .filter((u) => u.githubLogin?.trim() && u.slackId?.trim())
      .map((u): readonly [string, string] => [u.githubLogin, u.slackId]),
  );
};
