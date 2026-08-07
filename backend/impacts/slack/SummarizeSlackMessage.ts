import { ChatCompletionService } from '@backend/openai/chat_completion.service';
import { MessageShortcut } from '@backend/slack/types';
import { Injectable } from '@nestjs/common';
import { ChatCompletionType } from '@shared/completions';
import { IUser } from '@shared/types';
import { ChatCompletionMessageParam } from 'openai/resources';

@Injectable()
export class SummarizeSlackMessage {
  constructor(private readonly chatCompletionService: ChatCompletionService) {}

  summarize(shortcutInteraction: MessageShortcut, user: IUser) {
    const messageText = getMessageText(shortcutInteraction);
    const messages: ChatCompletionMessageParam[] = [
      {
        role: 'system',
        content: `From now on, you will be provided a text description of some work completed by an individual.`,
      },
      {
        role: 'system',
        content: `Please summarize that work into a title and 1-4 bullet points.`,
      },
      {
        role: 'system',
        content: `The format of the summary must be the title followed by bullet points describing the work and separate lines.`,
      },
      {
        role: 'system',
        content: `Do not include prefixes in the lines like "Title:" or "1." or "2.", any dashes or any dates`,
      },
      {
        role: 'system',
        content: `The text description of some work completed is as follows:`,
      },
      {
        role: 'user',
        content: messageText,
      },
    ];

    return this.chatCompletionService.runInJob(
      {
        userToken: user.token,
        organizationToken: user.organizationToken,
        type: ChatCompletionType.SLACK_MESSAGE_SUGGESTED_ENTRY,
      },
      messages,
      shortcutInteraction,
    );
  }
}

function getMessageText(shortcutInteraction: MessageShortcut) {
  const attachmentTexts =
    shortcutInteraction.message.attachments?.map(
      (attachment) => attachment.text,
    ) ?? [];
  return [shortcutInteraction.message.text, ...attachmentTexts]
    .filter((text) => text?.length > 0)
    .join('\n\n');
}
