import { WebClient } from '@slack/web-api';

import { ChannelMessageElement } from './ChannelMessageElement';

export const paginateAllMessages = async ({
  slack,
  channel,
  oldest,
  latest,
  throttleMs,
  handler,
}: {
  slack: WebClient;
  channel: string;
  oldest: string;
  latest: string;
  throttleMs?: number;
  handler: (messages: ChannelMessageElement[]) => void;
}) => {
  let nextCursor: string | undefined;
  do {
    const response = await slack.conversations.history({
      channel,
      oldest,
      latest,
      limit: 100,
      cursor: nextCursor,
    });
    if (throttleMs) {
      await new Promise((resolve) => setTimeout(resolve, throttleMs));
    }
    if (!response.ok) {
      throw new Error(`Failed to fetch Slack history: ${response.error}`);
    }
    nextCursor = response.response_metadata?.next_cursor;
    if (!response.messages) {
      throw new Error(
        `Undefined messages:\n${JSON.stringify({
          channel,
          oldest,
          latest,
          nextCursor,
          error: response.error,
        })}`,
      );
    }
    handler(response.messages.map((message) => ({ ...message, channel })));
    const threadParentMessages = response.messages.filter(
      (m) => m.ts && m.ts === m.thread_ts,
    );
    for (const parent of threadParentMessages) {
      await paginateThread({
        slack,
        channel,
        threadTs: parent.ts,
        throttleMs,
        handler,
      });
    }
  } while (nextCursor);
};
/**
 * More details on threads: https://api.slack.com/messaging/retrieving#finding_threads
 */
const paginateThread = async ({
  slack,
  channel,
  threadTs,
  throttleMs,
  handler,
}: {
  slack: WebClient;
  channel: string;
  threadTs: string;
  throttleMs?: number;
  handler: (messages: ChannelMessageElement[]) => void;
}) => {
  let nextCursor: string | undefined;
  do {
    const response = await slack.conversations.replies({
      channel,
      ts: threadTs,
      limit: 100,
      cursor: nextCursor,
    });
    if (throttleMs) {
      await new Promise((resolve) => setTimeout(resolve, throttleMs));
    }
    if (!response.ok) {
      throw new Error(`Failed to fetch Slack replies: ${response.error}`);
    }
    nextCursor = response.response_metadata?.next_cursor;
    if (!response.messages) {
      throw new Error(
        `Undefined messages:\n${JSON.stringify({
          channel,
          threadTs,
          nextCursor,
          error: response.error,
        })}`,
      );
    }
    // Don't include the parent message since this method receives the parent message as an argument.
    handler(
      response.messages
        .filter((m) => m.ts !== m.thread_ts)
        .map((message) => ({ ...message, channel })),
    );
  } while (nextCursor);
};
