import { FeaturesService } from '@backend/features/features.service';
import { Injectable } from '@nestjs/common';
import { Feature } from '@shared/features';
import { IUser, OrganizationToken, UserToken } from '@shared/types';
import { reverse, uniqBy } from 'lodash';

import { BedrockConfigurationService } from './configuration/bedrock-configuration.service';
import { parseJiraTicketStateChanged } from './jira';
import { NameMapping, parseLinearTicketStateChanged } from './linear';
import { ChannelMessageElement } from './messages/ChannelMessageElement';
import { ITicket } from './tickets';

@Injectable()
export class TicketParser {
  constructor(
    private readonly featuresService: FeaturesService,
    private readonly bedrockConfigurationService: BedrockConfigurationService,
  ) {}

  async parseTickets({
    organizationToken,
    fetchedJiraTickets,
    allUsers,
    allMessages,
  }: {
    organizationToken: OrganizationToken;
    fetchedJiraTickets: ITicket[];
    allUsers: IUser[];
    allMessages: ChannelMessageElement[];
  }): Promise<ITicket[]> {
    for (const user of allUsers) {
      if (user.organizationToken !== organizationToken) {
        throw new Error(
          `Got user ${user.token} from ${user.organizationToken} but expected ${organizationToken}`,
        );
      }
    }
    const enrollments =
      await this.bedrockConfigurationService.getEnrollmentsByUser(
        organizationToken,
        allUsers.map((u) => u.token),
      );

    const linearTicketParsingEnabled = await this.featuresService.booleanValue(
      Feature.ENABLE_BEDROCK_LINEAR_PARSING,
      organizationToken,
    );
    const linearNameOverrides = new Map(
      enrollments
        .filter((e) => !!e.linearName)
        .map((e) => {
          return [e.user.token, e.linearName];
        }),
    );
    // We create a copy of the messages since `reverse` mutates.
    const reversedMessages = reverse([...allMessages]);

    const linearTickets = linearTicketParsingEnabled
      ? uniqBy(
          reversedMessages
            .map((message) => {
              return parseLinearTicketStateChanged(
                toNameMapping(allUsers, linearNameOverrides),
                message,
              );
            })
            .filter((t) => !!t),
          (ticket) => ticket.ticketId,
        )
      : [];

    const jiraTicketParsingEnabled = await this.featuresService.booleanValue(
      Feature.ENABLE_BEDROCK_JIRA_PARSING,
      organizationToken,
    );
    const jiraNameOverrides = new Map(
      enrollments
        .filter((e) => !!e.jiraName)
        .map((e) => {
          return [e.user.token, e.jiraName];
        }),
    );
    const jiraTickets = jiraTicketParsingEnabled
      ? uniqBy(
          [
            ...fetchedJiraTickets,
            ...reversedMessages
              .map((message) => {
                return parseJiraTicketStateChanged(
                  toNameMapping(allUsers, jiraNameOverrides),
                  message,
                );
              })
              .filter((t) => !!t),
          ],
          (ticket) => ticket.ticketId,
        )
      : [...fetchedJiraTickets];

    return [...linearTickets, ...jiraTickets];
  }
}

const toNameMapping = (
  users: IUser[],
  overrideNameByUser: Map<UserToken, string>,
): NameMapping => {
  const mapping: NameMapping = {};
  for (const user of users) {
    const name = overrideNameByUser.get(user.token) ?? user.name;
    mapping[name.toLowerCase()] = user.slackId;
  }
  return mapping;
};
