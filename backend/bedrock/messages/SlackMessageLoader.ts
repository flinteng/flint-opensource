import { SlackAccessService } from '@backend/slack/slack_access.service';
import { Injectable } from '@nestjs/common';
import { OrganizationToken } from '@shared/types';
import { ErrorCode, WebClient } from '@slack/web-api';
import { sortBy } from 'lodash';

import { ChannelMessageElement } from './ChannelMessageElement';
import { paginateAllMessages } from './paginateAllMessages';

const ignoreableErrors = ['channel_not_found', 'is_archived'];

@Injectable()
export class SlackMessageLoader {
  name = 'Slack';

  constructor(private readonly slackAccessService: SlackAccessService) {}

  async loadMessages(
    channelId: string,
    organizationToken: OrganizationToken,
    oldest: string,
    latest: string,
  ): Promise<ChannelMessageElement[]> {
    const throttleMs = process.env.SLACK_MESSAGE_LOAD_THROTTLE
      ? parseInt(process.env.SLACK_MESSAGE_LOAD_THROTTLE)
      : 0;

    try {
      return await this.load(
        organizationToken,
        channelId,
        oldest,
        latest,
        throttleMs,
      );
    } catch (error) {
      if (error.code !== ErrorCode.PlatformError) {
        throw error;
      }
      if (error?.data?.error === 'not_in_channel') {
        const client = await this.slackAccessService.getSlackClient(
          organizationToken,
        );
        const success = await joinChannel(client, channelId);

        if (!success) {
          return [];
        }

        return await this.loadMessages(
          channelId,
          organizationToken,
          oldest,
          latest,
        );
      }

      if (!ignoreableErrors.includes(error?.data?.error)) {
        throw error;
      }
      return [];
    }
  }

  private async load(
    organizationToken: OrganizationToken,
    channelId: string,
    oldest: string,
    latest: string,
    throttleMs: number,
  ): Promise<ChannelMessageElement[]> {
    const slack: WebClient = await this.slackAccessService.getSlackClient(
      organizationToken,
    );

    const allMessages: ChannelMessageElement[] = [];
    const handler = (messages: ChannelMessageElement[]) => {
      allMessages.push(
        // Manually filter messages that may come from threads.
        // We do this here because the existing `paginateAllMessages` behaviour is
        // used by the python notebook.
        // In the future, `paginateAllMessages` should filter thread messages instead.
        ...messages.filter((m) => {
          if (!m.ts) {
            return false;
          }
          const ts = parseFloat(m.ts);
          return ts >= parseFloat(oldest) && ts <= parseFloat(latest);
        }),
      );
    };

    await paginateAllMessages({
      slack,
      channel: channelId,
      oldest,
      latest,
      throttleMs,
      handler,
    });

    const sortedMessages = sortBy(allMessages, ['channel', 'ts']);
    if (sortedMessages.length > 0) {
      console.log(
        `Retrieved ${sortedMessages.length} messages from ${channelId}`,
      );
    }

    return sortedMessages;
  }
}

/**
 * Returns false if the channel is archived or not found and should be ignored. true otherwise.
 * May throw an exception from the slack API.
 */
const joinChannel = async (
  client: WebClient,
  channelId: string,
): Promise<boolean> => {
  try {
    await client.conversations.join({ channel: channelId });
  } catch (error) {
    if (error.code !== ErrorCode.PlatformError) {
      throw error;
    }
    if (ignoreableErrors.includes(error?.data?.error)) {
      return false;
    }
    throw error;
  }
  return true;
};
