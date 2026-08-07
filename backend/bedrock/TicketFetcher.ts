import { JiraClient } from '@backend/jira/client/JiraClient';
import { Injectable, Logger } from '@nestjs/common';
import { formatLongDate } from '@shared/formatLongDate';
import { IUser, OrganizationToken } from '@shared/types';

import { ITicket, TicketOrigin, TicketState } from './tickets';

@Injectable()
export class TicketFetcher {
  private readonly logger = new Logger(TicketFetcher.name);

  constructor(private readonly jiraClient: JiraClient) {}

  async fetchJiraTickets(
    organizationToken: OrganizationToken,
    allUsers: IUser[],
    startDate: Date,
    endDate: Date,
    nextTs: () => string,
  ): Promise<ITicket[]> {
    for (const user of allUsers) {
      if (user.organizationToken !== organizationToken) {
        throw new Error(
          `Got user ${user.token} from ${user.organizationToken} but expected ${organizationToken}`,
        );
      }
    }

    const isJiraConnected = await this.jiraClient.isJiraConnected(
      organizationToken,
    );
    if (!isJiraConnected) {
      return [];
    }

    const usersByEmail = new Map(
      allUsers.flatMap((u): Array<readonly [string, IUser]> => {
        if (u.googleEmail) {
          return [
            [u.email, u],
            [u.googleEmail, u],
          ];
        }
        return [[u.email, u]];
      }),
    );

    const issues = await this.jiraClient.findJiraTickets(
      organizationToken,
      'Done',
      startDate,
      endDate,
    );

    this.logger.log(
      `Fetched ${
        issues.length
      } tickets from Jira direct integration for ${organizationToken} between ${formatLongDate(
        startDate,
        true,
      )} and ${formatLongDate(endDate, true)}`,
    );
    return issues.map((issue): ITicket => {
      const assigneeEmail = issue.fields.assignee?.emailAddress;
      const user = assigneeEmail ? usersByEmail.get(assigneeEmail) : null;

      const assigneeSlackId = user?.slackId;
      const assigneeName = user?.name;
      const ts = nextTs();

      return {
        origin: TicketOrigin.JIRA_DIRECT_INTEGRATION,
        ts,
        attachment: null,
        assigneeSlackId,
        assigneeName,
        ticketId: issue.key,
        ticketName: issue.fields.summary,
        state: TicketState.DONE,
        doneDate: new Date(issue.fields.resolutiondate),
        ticketUrl: issue.permalink,
      };
    });
  }
}
