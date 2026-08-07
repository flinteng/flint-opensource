import { Injectable } from '@nestjs/common';
import { BedrockReportType } from '@shared/bedrock';
import { pick } from 'lodash';
import OpenAI from 'openai';
import { zodResponseFormat } from 'openai/helpers/zod';
import { ChatCompletionCreateParamsBase } from 'openai/resources/chat/completions';
import { z } from 'zod';

import { ISyntheticPullRequestsBedrockReport } from '../IBedrockReport';
import { ChannelMessageElement } from '../messages/ChannelMessageElement';
import { ReportResponse } from '../reports/IReportResponse';
import { GenerateReportOpts, IPullRequest } from './GenerateReportOpts';
import { MessageSourcer, Sourced } from './MessageSourcer';
import { StatusReportSanitizer } from './StatusReportSanitizer';
import { UserReferenceReplacer } from './UserReferenceReplacer';
import { hasEnoughMessages } from './hasEnoughMessages';
import { toReportStatistics } from './toReportStatistics';

const WorkItem = z.object({
  task_title: z.string({
    description:
      'A short title describing the work I did. I should be specific without making anything up.',
  }),
  supporting_work_tasks: z.array(z.string({}), {
    description:
      'A list of bullet points of specific work performed. Include pull request titles that contributed to the work. Be specific about the work and include any context necessary.',
  }),
  ts: z.array(z.string(), {
    description:
      "The 'ts' field of any messages that are used to make a decision. You can include the 'ts' of multiple messages if they are related.",
  }),
  task_completed: z.string({
    description: 'The description of what work I actually performed myself.',
  }),
  reason_for_inclusion: z.string({
    description: 'Why this work item was chosen',
  }),
  context: z.string({
    description:
      "Context about the task completed. Do not lie and include context that isn't real.",
  }),
  impact_score: z.number({
    description:
      'A score between 0.0-1.0 of how related this work was to my job at the company.',
  }),
});
export type IWorkItemSyntheticPullRequests = z.infer<typeof WorkItem>;

const StatusReport = z.object({
  work_items: z.array(WorkItem),
});

export interface IStatusReportSyntheticPullRequests {
  work_items: Array<Sourced<IWorkItemSyntheticPullRequests>>;
}

@Injectable()
export class SyntheticPullRequestsWorkReportGenerator {
  private readonly openai: OpenAI;
  constructor(
    private readonly messageSourcer: MessageSourcer,
    private readonly userReferenceReplacer: UserReferenceReplacer,
    private readonly statusReportSanitizer: StatusReportSanitizer,
  ) {
    this.openai = new OpenAI({
      organization: 'org-0YYU1KTuCiZsyalpKD8r9uoQ',
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  // TODO: Handle hitting token limits gracefully.
  async generate(
    opts: GenerateReportOpts,
  ): Promise<ReportResponse<ISyntheticPullRequestsBedrockReport>> {
    if (!hasEnoughMessages(opts)) {
      return {
        statistics: toReportStatistics(opts),
        prompt: [],
        report: {
          type: BedrockReportType.SYNTHETIC_PULL_REQUESTS,
          output: { work_items: [] },
        },
      };
    }
    const {
      user,
      organizationToken,
      allMessages,
      pullRequests,
      maxEntryCount,
      suggestedEntryCount,
    } = opts;
    const prompt = this.prompt(
      user.slackId,
      allMessages,
      pullRequests,
      maxEntryCount,
      suggestedEntryCount,
    );
    const response = await this.openai.beta.chat.completions.parse({
      model: 'gpt-4o-2024-08-06',
      temperature: 0,
      top_p: 0.2,
      messages: prompt,
      response_format: zodResponseFormat(StatusReport, 'SummaryOfDailyWork'),
    });
    const summaryStr = response.choices[0].message.content;
    if (!summaryStr) {
      throw new Error(
        'Did not receive response from OpenAI. Did we exceed a token limit?',
      );
    }

    const rawOutput = StatusReport.parse(
      JSON.parse(summaryStr),
    ) as IStatusReportSyntheticPullRequests;
    rawOutput.work_items = this.statusReportSanitizer.sanitize(
      rawOutput.work_items,
    );
    rawOutput.work_items =
      await this.userReferenceReplacer.replaceSlackReferences(
        organizationToken,
        rawOutput.work_items,
      );

    const relevantMessageIds = new Set(
      rawOutput.work_items.flatMap((item) => item.ts),
    );
    const relevantMessages = allMessages.filter((message) =>
      relevantMessageIds.has(message.ts),
    );
    const sourcedWorkItems: IStatusReportSyntheticPullRequests['work_items'] =
      [];

    for (const item of rawOutput.work_items) {
      const sourced = await this.messageSourcer.toSourced(
        organizationToken,
        item,
        relevantMessages,
        [],
        pullRequests,
      );
      sourcedWorkItems.push(sourced);
    }
    const output: IStatusReportSyntheticPullRequests = {
      work_items: sourcedWorkItems,
    };
    const report: ISyntheticPullRequestsBedrockReport = {
      type: BedrockReportType.SYNTHETIC_PULL_REQUESTS,
      output,
    };

    return { statistics: toReportStatistics(opts), report, prompt };
  }

  private prompt(
    userId: string,
    messages: ChannelMessageElement[],
    pullRequests: IPullRequest[],
    maxEntryCount: number,
    suggestedEntryCount: number,
  ): ChatCompletionCreateParamsBase['messages'] {
    const promptv2 = `You are an employee at a company that uses the Slack messaging application.

Your manager has asked you to write a status report of the work you completed during the week based on the slack messages sent by all users at the company and any GitHub pull requests you opened.

To create a status report you should:
 1. Group pull requests in to 'projects', these projects may be referenced in Slack or mentioned in your status report.
 1. Identify any messages sent by you or conversations that involve you that may be relevant to your work or tasks you have completed. You should ignore messages not related to work.
 2. Identify any projects using the messages provided. A project is something that involves meetings, documents, pull requests, or discussion. You can also group messages in to a "Miscellaneous" project if they're small tasks not contributing to a larger initiative. A project is not a singular task.
 3. Identify any pull requests that you should include in your status report. You should mention a pull request unless they are extremely trivial. You can use the description and title of the pull request.
 4. Using the projects, messages, and pull requests, create a status report that lists the tasks you completed this week and include how it fits in to any projects at the company in one to two sentences. The first sentence should start with a verb and be in past tense. You should mention all relevant pull requests. You should be specific about any tasks completed and avoid broad language. Your manager should be able to read the status report as a standalone document. 

When creating the status report you should never overstate the work by making it sound more important than it is, you should be impartial in your writing. Try to include any context necessary to understand the work.

You will receive a list of messages sent in slack as input with one message per line.
Here is an example message:
  \`\`\`
${JSON.stringify({
  user: userId,
  message: 'This is an example message sent in slack',
  ts: '',
})}
\`\`\`
The \`user\` field is the user's slack id.
The \`message\` field is the message sent by the user.
The \`thread_summary\` field is a summarized version of the conversation that happened in a thread within that message. You should use both the \`thread_summary\` and \`message\`.
The \`ts\` field is the message id.

Here are examples of tasks the are considered work:
 - Opening a pull request
 - Making decisions
 - Helping another person on the team with their work
 - Creating documentation
 - Sales related work
 - Engineering related work
 - Product manager related work


Here are examples of tasks that are not worth mentioning:
 - Cancelling meetings
 - Deploying a service to production, unless there was an exceptional reason for the deploy

Select 0 to ${maxEntryCount} \`work_items\` to include in the status report, try to pick the most impactful items. It's okay to decide that no item is worth including in your status report. An average status report should have ${suggestedEntryCount} items, but don't make up any work. You should mention all pull requests opened by ${userId}, but you can group multiple pull requests in to one work item if they are related to the same work.

If a task is about pull requests, you can use the pull request titles to decide the task title.

The list of messages that happened in slack is below with one JSON object per line:
`;
    const githubContent = pullRequests
      .map((pr) =>
        JSON.stringify(
          pick(
            {
              ...pr,
              user: userId,
              message:
                `Here is a pull request that I created:\n` +
                pr.title +
                `\n` +
                pr.description,
            },
            ['user', 'message', 'ts'],
          ),
        ),
      )
      .join('\n');
    const slackContent = messages
      .map((m: ChannelMessageElement) =>
        JSON.stringify(
          pick({ ...m, message: m.text }, ['user', 'message', 'ts']),
        ),
      )
      .join('\n');
    const combinedContent = githubContent + '\n' + slackContent;
    return [
      { role: 'system', content: promptv2 },
      { role: 'user', content: combinedContent },
    ];
  }
}
