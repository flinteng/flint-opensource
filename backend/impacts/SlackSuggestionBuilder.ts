import { ISessionUserSnapshot } from '@backend/auth/session_user';
import { OpenaiService } from '@backend/openai/openai.service';
import { MessageShortcut } from '@backend/slack/types';
import { UsersService } from '@backend/users/users.service';
import { Injectable, NotFoundException } from '@nestjs/common';
import { ChatCompletionToken } from '@shared/completions';
import { ISuggestedEntry, SuggestedEntryState } from '@shared/impacts';
import { FLINT_USER } from '@shared/types';
import { uniqBy } from 'lodash';
import { In } from 'typeorm';

import {
  sanitizeString,
  sanitizeSummaryPoint,
} from '../openai/sanitizeSummaryPoint';

@Injectable()
export class SlackSuggestionBuilder {
  constructor(
    private readonly usersService: UsersService,
    private readonly openaiService: OpenaiService,
  ) {}

  private async parseCompletion(
    chatCompletionToken: ChatCompletionToken,
    currentUser: ISessionUserSnapshot,
  ) {
    const completion = await this.openaiService.getChatCompletion(
      chatCompletionToken,
    );
    if (!completion || completion.userToken !== currentUser.token) {
      throw new NotFoundException();
    }

    if (!completion.response) {
      // suggestion with no title signifies still generating the suggestion
      return { date: new Date() };
    }

    const shortcutInteraction: MessageShortcut = completion.source
      ? JSON.parse(completion.source)
      : undefined;
    if (!shortcutInteraction?.message) {
      return {};
    }

    const date = new Date(parseFloat(shortcutInteraction.message.ts) * 1000);
    const messageUser = shortcutInteraction.message.user
      ? await this.usersService.getBySlackId(
          currentUser.organizationToken,
          shortcutInteraction.message.user,
        )
      : undefined;
    const interactionUser = shortcutInteraction.user
      ? await this.usersService.getBySlackId(
          currentUser.organizationToken,
          shortcutInteraction.user.id,
        )
      : undefined;
    const mentionedSlackIds: string[] = (
      shortcutInteraction.message.text.match(SLACK_MENTION_REGEX) ?? []
    ).map((token) => token.slice(2, -1));
    const mentionedUsers = await this.usersService.findUsersWhere({
      slackId: In(mentionedSlackIds),
      organizationToken: currentUser.organizationToken,
    });
    const sortedMentionedUsers = mentionedSlackIds
      .map((slackId) => mentionedUsers.find((user) => user.slackId === slackId))
      .filter((user) => !!user);
    const replyUsers = shortcutInteraction.message.reply_users
      ? await this.usersService.findUsersWhere({
          slackId: In(shortcutInteraction.message.reply_users),
          organizationToken: currentUser.organizationToken,
        })
      : [];
    const [titleLine, ...summaryPoints] = completion.response.split('\n');
    const listItems = summaryPoints
      .filter((point) => point.trim().length > 0)
      .map((point) => `* ${sanitizeSummaryPoint(point, mentionedUsers)}`);
    const links: string[][] = (
      shortcutInteraction.message.text.match(SLACK_LINK_REGEX) ?? []
    ).map((url) => url.slice(1, -1).split('|'));
    for (const [url, label] of links) {
      listItems.push(`* ${label ? `[${label}]` : ''}(${url})`);
    }
    const description = listItems.join('\n');
    const title = sanitizeString(titleLine);

    return {
      messageUser,
      interactionUser,
      replyUsers,
      mentionedUsers,
      sortedMentionedUsers,
      description,
      title,
      date,
    };
  }

  async buildSuggestionFromCompletion(
    chatCompletionToken: ChatCompletionToken,
    user: ISessionUserSnapshot,
  ): Promise<Partial<ISuggestedEntry>> {
    const {
      messageUser,
      interactionUser,
      replyUsers = [],
      mentionedUsers = [],
      sortedMentionedUsers = [],
      description,
      title,
      date,
    } = await this.parseCompletion(chatCompletionToken, user);

    let suggestionUser = messageUser;

    if (!suggestionUser || interactionUser.token === suggestionUser.token) {
      suggestionUser = sortedMentionedUsers[0];
    }

    const collaborators = uniqBy(
      [interactionUser, messageUser, ...replyUsers, ...mentionedUsers].filter(
        (user) => !!user && user.token !== suggestionUser?.token,
      ),
      'token',
    );

    return {
      state: title ? SuggestedEntryState.READY : SuggestedEntryState.PENDING,
      user: suggestionUser,
      collaborators,
      title,
      description,
      date,
      suggestor: FLINT_USER as any,
    };
  }

  async buildEntryFromCompletion(
    chatCompletionToken: ChatCompletionToken,
    currentUser: ISessionUserSnapshot,
  ): Promise<Partial<ISuggestedEntry>> {
    const {
      messageUser,
      interactionUser,
      replyUsers = [],
      mentionedUsers = [],
      description,
      title,
      date,
    } = await this.parseCompletion(chatCompletionToken, currentUser);

    const entryUser = interactionUser;
    const collaborators = uniqBy(
      [messageUser, ...replyUsers, ...mentionedUsers].filter(
        (user) => !!user && user.token !== entryUser?.token,
      ),
      'token',
    );

    return {
      state: title ? SuggestedEntryState.READY : SuggestedEntryState.PENDING,
      user: entryUser,
      collaborators,
      title,
      description,
      date,
      suggestor: FLINT_USER as any,
    };
  }
}

const SLACK_LINK_REGEX =
  /<(https?:\/\/[\w]+(?:\.[\w]+)+(?:\/[\w-?=%&@$#_.+]+)*\/?)(?:\|((?:[^>])+))?>/g;
const SLACK_MENTION_REGEX = /<@[A-Z0-9]*>/g;
