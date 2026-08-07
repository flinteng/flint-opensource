import { markdownToRichTextBlock } from '@backend/common/slack/markdownToRichTextBlock';
import { dividerBlock, markdownBlock } from '@backend/slack/blocks';
import { Injectable } from '@nestjs/common';
import {
  BedrockJournalSpec,
  BedrockReportPresentation,
  BedrockReportType,
} from '@shared/bedrock';
import { exhaustiveCheck } from '@shared/exhaustiveCheck';
import { formatLongDate } from '@shared/formatLongDate';
import { IUser } from '@shared/types';
import {
  KnownBlock,
  RichTextBlock,
  RichTextLink,
  RichTextList,
  RichTextSection,
  RichTextText,
} from '@slack/types';
import { min } from 'date-fns';

import {
  IBasicBedrockReport,
  IBedrockReport,
  IExplicitUserIdBedrockReport,
  IGroupedPullRequestsBedrockReport,
  ISyntheticPrAndTicketBedrockReport,
  ISyntheticPrAndTicketBedrockReportV2,
  ISyntheticPullRequestsBedrockReport,
  IWithMessageBedrockReport,
} from '../IBedrockReport';
import { IWorkItemExplicitUserId } from '../generators/ExplicitUserIdWorkReportGenerator';
import { IWorkItemGroupedPullRequests } from '../generators/GroupedPullRequestsWorkReportGenerator';
import { SourceInfo, SourceInfoType } from '../generators/MessageSourcer';
import { IWorkItemSyntheticPullRequests } from '../generators/SyntheticPullRequestsWorkReportGenerator';
import { IWorkItemWithMessage } from '../generators/WithMessageWorkReportGenerator';

export interface IUserRunInfo {
  startDate: Date;
  endDate: Date;
  user: IUser;
}

export interface IPresentedJournal {
  journal: BedrockJournalSpec[];
  managerSummaryBlocks?: KnownBlock[];
}

// The output of these reports is similar enough to generate blocks / journals from with the same method
// because the types match.
type CommonSourcedMessageReport =
  | IGroupedPullRequestsBedrockReport
  | ISyntheticPullRequestsBedrockReport
  | IWithMessageBedrockReport
  | IExplicitUserIdBedrockReport
  | ISyntheticPrAndTicketBedrockReport
  | ISyntheticPrAndTicketBedrockReportV2;

@Injectable()
export class BedrockReportPresenter {
  async present(
    info: IUserRunInfo,
    report: IBedrockReport,
  ): Promise<BedrockReportPresentation> {
    const journal = await this.toJournal(info, report);
    return {
      journal,
      blocks: await this.toBlocks(info, report),
      // A report may include additional info at the `IBedrockReport` level which could be sensitive (raw messages),
      // so only store the report output since the OpenAI output should not reference any messages directly.
      raw: JSON.stringify(report.output),
      report,
    };
  }

  async toJournal(
    info: IUserRunInfo,
    report: IBedrockReport,
  ): Promise<BedrockJournalSpec[]> {
    switch (report.type) {
      case BedrockReportType.BASIC:
        return this.basicToJournalSpec(info, report);
      case BedrockReportType.WITH_MESSAGE:
      case BedrockReportType.SYNTHETIC_PULL_REQUESTS:
      case BedrockReportType.GROUPED_PULL_REQUESTS:
      case BedrockReportType.EXPLICIT_USER_ID:
      case BedrockReportType.SYNTHETIC_PR_AND_TICKET:
      case BedrockReportType.SYNTHETIC_PR_AND_TICKET_V2:
        return await this.sourcedReportToJournalSpec(info, report);
      default:
        exhaustiveCheck(report);
    }
  }

  async toBlocks(
    info: IUserRunInfo,
    report: IBedrockReport,
  ): Promise<KnownBlock[]> {
    switch (report.type) {
      case BedrockReportType.BASIC:
        return this.basicToBlocks(info, report);
      case BedrockReportType.WITH_MESSAGE:
      case BedrockReportType.SYNTHETIC_PULL_REQUESTS:
      case BedrockReportType.GROUPED_PULL_REQUESTS:
      case BedrockReportType.EXPLICIT_USER_ID:
      case BedrockReportType.SYNTHETIC_PR_AND_TICKET:
      case BedrockReportType.SYNTHETIC_PR_AND_TICKET_V2:
        return await this.sourcedReportToBlocks(info, report);
      default:
        exhaustiveCheck(report);
    }
  }

  private basicToBlocks(
    { startDate, endDate, user }: IUserRunInfo,
    report: IBasicBedrockReport,
  ): KnownBlock[] {
    const formattedStartDate = formatLongDate(startDate);
    const formattedEndDate = formatLongDate(endDate);

    const summary = report.output.work_items
      .flatMap((item) => [
        `* ${item.task_title}`,
        ...item.supporting_work_tasks.map((t) => `    * ${t}`),
      ])
      .join('\n');
    return [
      markdownBlock(
        `*${user.name}'s Weekly Summary*\n${formattedStartDate} - ${formattedEndDate}`,
      ),
      summary.length === 0
        ? markdownBlock('_No summary_')
        : markdownToRichTextBlock(summary),
    ];
  }

  private basicToJournalSpec(
    { startDate, endDate }: IUserRunInfo,
    report: IBasicBedrockReport,
  ): BedrockJournalSpec[] {
    const formattedStartDate = formatLongDate(startDate);
    const formattedEndDate = formatLongDate(endDate);
    const specs: BedrockJournalSpec[] = [];

    for (const item of report.output.work_items) {
      const taskList = item.supporting_work_tasks
        .map((t) => `* ${t}`)
        .join('\n');
      const descriptionMarkdown = `\n${taskList}\n* _Generated by Flint Scribe from data between ${formattedStartDate} to ${formattedEndDate}_`;
      specs.push({
        title: item.task_title,
        descriptionMarkdown,
        date: new Date(),
      });
    }

    return specs;
  }

  private async sourcedReportToJournalSpec(
    info: IUserRunInfo,
    report: CommonSourcedMessageReport,
  ): Promise<BedrockJournalSpec[]> {
    if (report.output.work_items.length === 0) {
      return [];
    }
    const { startDate, endDate } = info;
    const formattedStartDate = formatLongDate(startDate);
    const formattedEndDate = formatLongDate(endDate);

    const specs: BedrockJournalSpec[] = [];

    for (let i = 0; i < report.output.work_items.length; i++) {
      const item = report.output.work_items[i];
      const taskMarkdown = toTaskSupportingWorkMarkdown(item);
      const sourceStr = toSourceString(item.sources, '\n* ');

      const referencedDates = item.sources.map(({ date }) => date);
      const date =
        referencedDates.length === 0 ? new Date() : min(referencedDates);

      const descriptionMarkdown = `${taskMarkdown}${sourceStr}\n* _Generated by Flint Scribe from data between ${formattedStartDate} to ${formattedEndDate}_`;

      specs.push({
        title: item.task_title,
        descriptionMarkdown,
        date,
      });
    }

    return specs;
  }

  private async sourcedReportToBlocks(
    { startDate, endDate, user }: IUserRunInfo,
    report: CommonSourcedMessageReport,
  ): Promise<KnownBlock[]> {
    const formattedStartDate = formatLongDate(startDate);
    const formattedEndDate = formatLongDate(endDate);

    const summaryLines = [];
    for (const item of report.output.work_items) {
      summaryLines.push(`* ${item.task_title}`);
      const supportingWork = await toTaskSupportingWorkMarkdown(item, '    *');
      summaryLines.push(supportingWork);

      const sourceStr = toSourceString(item.sources, '    * ');
      if (sourceStr.length > 0) {
        summaryLines.push(sourceStr);
      }
    }
    const summary = summaryLines.join('\n');
    return [
      markdownBlock(
        `*${user.name}'s Weekly Summary*\n${formattedStartDate} - ${formattedEndDate}`,
      ),
      markdownBlock(summary.length === 0 ? '_No summary_' : summary),
    ];
  }
}

export const reportSummaryBlocks = (
  workItem:
    | IWorkItemWithMessage
    | IWorkItemSyntheticPullRequests
    | IWorkItemGroupedPullRequests
    | IWorkItemExplicitUserId,
  sourceInfo: SourceInfo[],
): KnownBlock[] => {
  const bullets: RichTextList['elements'] = workItem.supporting_work_tasks.map(
    (task) => ({
      type: 'rich_text_section',
      elements: [
        {
          type: 'text',
          text: task,
        },
      ],
    }),
  );
  const sourceString = toSourceString(sourceInfo, '');
  const sourceElement: RichTextSection = {
    type: 'rich_text_section',
    elements: toSlackSourceString(sourceInfo),
  };
  const elements: RichTextBlock['elements'] = [
    {
      type: 'rich_text_section',
      elements: [
        {
          text: workItem.task_title,
          type: 'text',
        },
      ],
    },
    {
      type: 'rich_text_list',
      style: 'bullet',
      elements: [...bullets, ...(sourceString ? [sourceElement] : [])],
    },
  ];

  const richTextBlock: RichTextBlock = {
    type: 'rich_text',
    elements,
  };
  return [dividerBlock(), richTextBlock];
};

const toTaskSupportingWorkMarkdown = (
  workItem:
    | IWorkItemWithMessage
    | IWorkItemSyntheticPullRequests
    | IWorkItemGroupedPullRequests
    | IWorkItemExplicitUserId,
  prefix: string = '* ',
): string => {
  const taskList: string[] = [];
  for (const task of workItem.supporting_work_tasks) {
    taskList.push(`${prefix}${task}`);
  }

  return taskList.join('\n');
};

/**
 * returns an empty string when there are no sources, ignoring the prefix.
 */
const toSourceString = (
  sourceInfo: SourceInfo[],
  prefix: string,
): string | undefined => {
  const list = toSourceList(sourceInfo);
  if (list.length === 0) {
    return '';
  }
  return `${prefix}${list.join(', ')}`;
};

const toSourceList = (sourceInfo: SourceInfo[]): string[] => {
  const permalinks: string[] = [];
  for (let i = 0; i < sourceInfo.length; i++) {
    const info = sourceInfo[i];
    const indexString = sourceInfo.length > 1 ? `[${i + 1}]` : '';
    switch (info.type) {
      case SourceInfoType.DIRECT_JIRA:
        permalinks.push(`[Source${indexString} (Jira)](${info.link})`);
        break;
      case SourceInfoType.SLACK: {
        const channelString = info.channel ? ` (#${info.channel})` : '';
        permalinks.push(
          `[Source${indexString}${channelString}](${info.permalink})`,
        );
        break;
      }
      case SourceInfoType.DIRECT_GITHUB: {
        permalinks.push(`[Source${indexString} (GitHub)](${info.link})`);
        break;
      }
      default:
        exhaustiveCheck(info);
    }
  }

  return permalinks;
};

export const toSlackSourceString = (
  sourceInfo: SourceInfo[],
): Array<RichTextText | RichTextLink> => {
  const links: Array<RichTextText | RichTextLink> = [];
  for (let i = 0; i < sourceInfo.length; i++) {
    const info = sourceInfo[i];
    switch (info.type) {
      case SourceInfoType.DIRECT_JIRA: {
        links.push({
          type: 'link',
          text: `Source ${i + 1}`,
          url: info.link,
        });
        break;
      }
      case SourceInfoType.SLACK: {
        links.push({
          type: 'link',
          text: `Source ${i + 1}`,
          url: info.permalink,
        });
        break;
      }
      case SourceInfoType.DIRECT_GITHUB: {
        links.push({
          type: 'link',
          text: `Source ${i + 1}`,
          url: info.link,
        });
        break;
      }
      default:
        exhaustiveCheck(info);
    }
    if (i !== sourceInfo.length - 1) {
      links.push({
        type: 'text',
        text: ', ',
      });
    }
  }
  return links;
};
