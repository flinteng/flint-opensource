import { groupBy, sortBy } from 'lodash';

import { ChannelMessageElement } from './ChannelMessageElement';
import { GitHubMapping, parseGitHubMessage } from './parseGitHubMessage';

/**
 * Filters `ChannelMessageElement[]` to only messages adjacent to messages
 * from the given `userId`. `adjacentCount` = 0 only includes messages from the `userId`.
 */

export const onlyAdjacentMessages = (
  mapping: GitHubMapping,
  userId: string,
  adjacentCount: number,
  messages: ChannelMessageElement[],
): ChannelMessageElement[] => {
  const filteredMessages: ChannelMessageElement[] = [];

  const messagesByChannel = groupBy(messages, 'channel');
  for (const channel of Object.keys(messagesByChannel)) {
    const channelMessages = sortBy(messagesByChannel[channel], 'ts');
    const filter: boolean[] = new Array(channelMessages.length).fill(false);

    for (let i = 0; i < channelMessages.length; i++) {
      const message = channelMessages[i];
      const matchesTargetUser =
        message.user === userId ||
        parseGitHubMessage(mapping, message)?.user === userId;
      if (matchesTargetUser) {
        filter.fill(
          true,
          Math.max(0, i - adjacentCount),
          Math.min(filter.length, i + adjacentCount + 1),
        );
      }
    }

    filteredMessages.push(
      ...channelMessages.filter((_, index) => filter[index]),
    );
  }
  return sortBy(filteredMessages, ['channel', 'ts']);
};
