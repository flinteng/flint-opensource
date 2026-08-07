import { Injectable } from '@nestjs/common';
import { pick } from 'lodash';
import OpenAI from 'openai';
import { zodResponseFormat } from 'openai/helpers/zod';
import {
  ChatCompletionCreateParamsBase,
  ChatCompletionMessageParam,
} from 'openai/resources/chat/completions';
import { z } from 'zod';

import { ChannelMessageElement } from '../messages/ChannelMessageElement';

const model = 'gpt-4o-2024-11-20';

const ConversationReport = z.object({
  relevant_conversations: z.array(
    z.object({
      conversation_id: z.string({
        description: 'Unique identifier for the conversation.',
      }),
      ts: z.array(
        z.string({
          description:
            'The "ts" value of the messages that constitute this conversation',
        }),
        {
          description: 'An array of message "ts" values',
        },
      ),
      topic: z.string({ description: 'The main topic of the conversation.' }),
      participants: z.array(
        z.string({ description: 'identifier of a participant' }),
        { description: 'List of participants in the conversation.' },
      ),
      date: z.string({ description: 'Date when the conversation took place.' }),
      summary: z.string({
        description: 'A brief summary of the conversation.',
      }),
      keywords: z.array(
        z.string({ description: 'A specific keyword related to the work.' }),
        {
          description:
            'Keywords related to the work that can help in retrieval of information.',
        },
      ),
    }),
    {
      description:
        'A list of conversations that are deemed important for the report.',
    },
  ),
  irrelevant_messages: z.array(
    z.object({
      message_id: z.string({
        description: 'Unique identifier for the message.',
      }),
      reason: z.string({
        description: 'Reason why the message is considered irrelevant.',
      }),
    }),
    {
      description: 'A list of messages that are not relevant to the report.',
    },
  ),
});

export type IConversationReport = z.infer<typeof ConversationReport>;

const GleaningStatus = z.object({
  status: z.enum(['done', 'continue'], {
    description:
      'done if all conversations have been extracted, continue otherwise',
  }),
});

const SYSTEM_PROMPT = `You are a software engineering manager reading slack conversations from your reports. 
You will receive a list of slack messages in JSON format with one message per line in the next message.

The \`user\` field is the user's slack id.
The \`message\` field is the message sent by the user.
The \`ts\` field is the message id.

Identify any conversations that are relevant to the work your report is doing, identify which messages are not relevant, and identify key words about the work that can be used to decide if a chunk should be retrieved in the future. ONLY reference messages told to you. Do not make anything up.

Important conversations may include important decisions, completed pull requests, mentoring others, technical discussions, or any other work a software engineer might do.

Keywords may include things like "technical discussion", "code", "ticket", "project", project names, etc. You can pick your own keywords but avoid catch-all terms like "other"`;

const GLEAN_PROMPT = `MANY conversations were missed. Try again using the same format. DO NOT MAKE ANYTHING UP. Only reference messages initially given to you. Add only the new conversations below using the same format:`;
const DONE_GLEAN_PROMPT =
  'Retrospectively check if all conversations have been correctly identified and included: answer done if so, or continue if there are still entities that need to be added.';

@Injectable()
export class WorkIdentifier {
  private readonly openai: OpenAI;
  constructor() {
    this.openai = new OpenAI({
      organization: 'org-0YYU1KTuCiZsyalpKD8r9uoQ',
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  async process(
    messages: ChannelMessageElement[],
    maxGleaningSteps: number,
  ): Promise<IConversationReport> {
    const slackContent = messages
      .map((m: ChannelMessageElement) =>
        JSON.stringify(
          pick({ ...m, message: m.text }, ['user', 'message', 'ts']),
        ),
      )
      .join('\n');
    const prompt: ChatCompletionCreateParamsBase['messages'] = [
      { role: 'system', content: SYSTEM_PROMPT },
    ];

    const { report: initialReport, newMessages } =
      await this.conversationReport(prompt, slackContent);

    prompt.push(...newMessages);
    const reports = [initialReport];

    for (let i = 0; i < maxGleaningSteps; i++) {
      const { report, newMessages: gleanMessages } = await this.gleanResponse(
        prompt,
      );
      prompt.push(...gleanMessages);
      reports.push(report);

      const { done, newMessages: gleanDoneMessages } =
        await this.gleanDoneResponse(prompt);
      prompt.push(...gleanDoneMessages);
      if (done) {
        break;
      }
    }

    return reports.slice(1).reduce((finalReport, report) => {
      const modifiedReport: IConversationReport = { ...finalReport };
      modifiedReport.relevant_conversations.push(
        ...report.relevant_conversations,
      );
      modifiedReport.irrelevant_messages.push(...report.irrelevant_messages);
      return modifiedReport;
    }, initialReport);
  }

  private async gleanDoneResponse(
    history: ChatCompletionCreateParamsBase['messages'],
  ): Promise<GleanDoneResponse> {
    const newMessage: ChatCompletionMessageParam = {
      role: 'user',
      content: DONE_GLEAN_PROMPT,
    };

    const prompt: ChatCompletionCreateParamsBase['messages'] = [
      ...history,
      newMessage,
    ];

    const response = await this.openai.beta.chat.completions.parse({
      model,
      temperature: 0,
      top_p: 0.2,
      messages: prompt,
      response_format: zodResponseFormat(GleaningStatus, 'gleaning_status'),
    });

    const raw = response.choices[0].message.content;
    if (!raw) {
      throw new Error(
        `did not receive response from OpenAI.\nchoices.length = ${
          response.choices.length
        }\n finish reasons: ${response.choices.map((c) => c.finish_reason)}`,
      );
    }

    const { status } = GleaningStatus.parse(JSON.parse(raw));
    return {
      done: status === 'done',
      newMessages: [newMessage, { role: 'assistant', content: raw }],
    };
  }

  private async gleanResponse(
    history: ChatCompletionCreateParamsBase['messages'],
  ): Promise<ConversationReportResponse> {
    const gleanMessage: ChatCompletionMessageParam = {
      role: 'user',
      content: GLEAN_PROMPT,
    };

    const prompt: ChatCompletionCreateParamsBase['messages'] = [
      ...history,
      gleanMessage,
    ];

    const response = await this.openai.beta.chat.completions.parse({
      model,
      temperature: 0,
      top_p: 0.2,
      messages: prompt,
      response_format: zodResponseFormat(
        ConversationReport,
        'conversation_report',
      ),
    });
    const raw = response.choices[0].message.content;
    if (!raw) {
      throw new Error(
        `did not receive response from OpenAI.\nchoices.length = ${
          response.choices.length
        }\n finish reasons: ${response.choices.map((c) => c.finish_reason)}`,
      );
    }

    const report: IConversationReport = ConversationReport.parse(
      JSON.parse(raw),
    );

    return {
      report,
      newMessages: [gleanMessage, { role: 'assistant', content: raw }],
    };
  }

  private async conversationReport(
    history: ChatCompletionCreateParamsBase['messages'],
    message?: string,
  ): Promise<ConversationReportResponse> {
    const newMessage: ChatCompletionMessageParam = message
      ? { role: 'user', content: message }
      : null;
    const prompt: ChatCompletionCreateParamsBase['messages'] = newMessage
      ? [...history, newMessage]
      : [...history];

    const response = await this.openai.beta.chat.completions.parse({
      model,
      temperature: 0,
      top_p: 0.2,
      messages: prompt,
      response_format: zodResponseFormat(
        ConversationReport,
        'conversation_report',
      ),
    });
    const raw = response.choices[0].message.content;
    if (!raw) {
      throw new Error(
        `did not receive response from OpenAI.\nchoices.length = ${
          response.choices.length
        }\n finish reasons: ${response.choices.map((c) => c.finish_reason)}`,
      );
    }
    const report = ConversationReport.parse(JSON.parse(raw));

    const assistantMessage: ChatCompletionMessageParam = {
      role: 'assistant',
      content: raw,
    };
    const newMessages: ChatCompletionCreateParamsBase['messages'] = newMessage
      ? [newMessage, assistantMessage]
      : [assistantMessage];
    return {
      report,
      newMessages,
    };
  }
}

interface GleanDoneResponse {
  done: boolean;
  newMessages: ChatCompletionCreateParamsBase['messages'];
}

interface ConversationReportResponse {
  report: IConversationReport;
  newMessages: ChatCompletionCreateParamsBase['messages'];
}
