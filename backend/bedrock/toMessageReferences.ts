import { groupBy, sortBy } from 'lodash';

import { ChannelMessageElement } from './messages/ChannelMessageElement';

export interface IMessageReferences {
  ts?: string[];
}

/**
 * `referencedMessages` is the messages that are still referenced after filtering out ambiguous / invalid message references.
 * `filteredTs` is the `ts` passed in after filtering out ambiguous/invalid message references.
 */
export const toMessageReferences = (
  tses: string[],
  relevantMessages: ChannelMessageElement[],
): {
  referencedMessages: Record<string, ChannelMessageElement>;
  filteredTs: string[];
} => {
  const referencedById = groupBy(
    relevantMessages.filter((m) => tses?.includes(m.ts)),
    'ts',
  );

  const seenThreadTs = new Set<string>();
  const seenTs = new Set<string>();
  const filteredTs: string[] = [];
  const filteredReferencedMessages: ChannelMessageElement[] = [];

  const sortedTs = sortBy(tses, (ts) => parseFloat(ts));
  for (const ts of sortedTs) {
    // Remove any non-existant messages or ambiguous messages.
    // In the future we'll include both the channel and ts which is what uniquely identifies a message.
    if (!referencedById[ts] || referencedById[ts].length !== 1) {
      continue;
    }
    const message = referencedById[ts][0];

    // We only reference a source exactly one time.
    if (seenTs.has(ts)) {
      continue;
    }
    // We only reference the earliest message in a thread if we have multiple from the same thread.
    if (message.thread_ts) {
      if (seenThreadTs.has(message.thread_ts)) {
        continue;
      }
      seenThreadTs.add(message.thread_ts);
    }

    filteredReferencedMessages.push(message);
    filteredTs.push(ts);
    seenTs.add(ts);
  }

  const referencedMessages: Record<string, ChannelMessageElement> = {};
  for (const msg of filteredReferencedMessages) {
    referencedMessages[msg.ts] = msg;
  }

  return {
    filteredTs,
    referencedMessages,
  };
};
