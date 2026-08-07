import { Attachment } from '@slack/web-api/dist/response/ConversationsHistoryResponse';

import { ChannelMessageElement } from './ChannelMessageElement';
import {
  findSlackMarkdownLinks,
  slackMarkdownToText,
} from './slackMarkdownToText';

// GitHub username -> Slack user id.
export type GitHubMapping = Map<string, string>;

export interface ParsedGitHubPullRequest {
  ts: string;

  attachment: Attachment;
  // The slack user id of the author.
  user?: string;
  githubUsername: string;
  // The original title before any processing
  originalTitle: string;
  // The title after stripping slack markdown
  title: string;
  // The original description before any processing
  originalDescription: string;
  // Description after stripping slack markdown
  description: string;
  url: string;
}

export const parseGitHubMessage = (
  mapping: GitHubMapping,
  message: ChannelMessageElement,
): ParsedGitHubPullRequest | undefined => {
  if (!message.attachments) {
    return undefined;
  }
  const attachment = findGitHubAttachment(message.attachments);
  if (
    !attachment?.pretext?.includes('Pull request opened') ||
    !attachment.title
  ) {
    return undefined;
  }
  const githubUsername = parseAuthor(attachment.pretext);
  const titleLinks = findSlackMarkdownLinks(attachment.title);
  if (titleLinks.length !== 1) {
    return undefined;
  }

  const title = titleLinks[0].text;
  if (!title) {
    return undefined;
  }
  const url = titleLinks[0].url;
  const description = attachment.text
    ? slackMarkdownToText(attachment.text)
    : '';
  const user = mapping.get(githubUsername);
  return {
    ts: message.ts,
    attachment,
    user,
    githubUsername,
    title,
    url,
    originalTitle: attachment.title ?? '',
    description,
    originalDescription: attachment.text ?? '',
  };
};

const parseAuthor = (pretext: string): string => {
  const links = findSlackMarkdownLinks(pretext);
  if (links.length !== 1) {
    throw new Error(
      `Unexpected number of links when trying to parse author, got ${links.length}. message:\n\`\`\`\n${pretext}\n\`\`\``,
    );
  }
  if (!links[0].text) {
    throw new Error('Missing author name in PR open messages');
  }
  return links[0].text;
};
const findGitHubAttachment = (
  attachments: Attachment[],
): Attachment | undefined => {
  for (const attachment of attachments) {
    if (attachment.pretext?.includes('Pull request opened')) {
      return attachment;
    }
  }
  return undefined;
};
