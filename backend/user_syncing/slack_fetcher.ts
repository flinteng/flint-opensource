import { SlackAccessService } from '@backend/slack/slack_access.service';
import { Injectable } from '@nestjs/common';
import { OrganizationToken } from '@shared/types';
import { Member } from '@slack/web-api/dist/response/UsersListResponse';

@Injectable()
export class SlackFetcher {
  constructor(private readonly slackAccessService: SlackAccessService) {}

  async getSlackMembers(
    organizationToken: OrganizationToken,
  ): Promise<Member[] | null> {
    const webClient = await this.slackAccessService.getSlackClient(
      organizationToken,
    );
    if (!webClient) {
      return null;
    }
    const response = await webClient.users.list();
    if (!response.ok) {
      throw new Error(`Failed to fetch Slack users: ${response.error}`);
    }

    return response.members.filter(shouldSynchronizeMember);
  }

  async processMembers(
    organizationToken: OrganizationToken,
    handler: (member: Member) => Promise<void>,
  ) {
    const webClient = await this.slackAccessService.getSlackClient(
      organizationToken,
    );
    if (!webClient) {
      return null;
    }

    let nextCursor = null;
    do {
      const response = await webClient.users.list({
        limit: 1000,
        cursor: nextCursor,
      });
      if (!response.ok) {
        throw new Error(`Failed to fetch Slack users: ${response.error}`);
      }
      nextCursor = response.response_metadata?.next_cursor;
      for (const member of response.members) {
        if (shouldSynchronizeMember(member)) {
          await handler(member);
        }
      }
    } while (nextCursor);
  }
}

/**
 * Reference: https://api.slack.com/types/user
 *
 * deleted: This user has been deactivated when the value of this field is true. Otherwise the value is false, or the field may not appear at all.
 * is_bot: Indicates whether the user is actually a bot user. Bleep bloop. Note that Slackbot is special, so is_bot will be false for it.
 */
const shouldSynchronizeMember = (member: Member) =>
  !member.is_bot && !member.deleted && member.name !== 'slackbot';
