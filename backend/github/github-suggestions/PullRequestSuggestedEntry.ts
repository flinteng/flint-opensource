import { ISessionUserSnapshot } from '@backend/auth/session_user';
import { ProcessTraced } from '@backend/common/bull';
import { ImpactsService } from '@backend/impacts/impacts.service';
import { journalSuggestionUrl } from '@backend/impacts/urls';
import { ChatCompletionService } from '@backend/openai/chat_completion.service';
import {
  sanitizeDescription,
  sanitizeString,
} from '@backend/openai/sanitizeSummaryPoint';
import { BlockBuilder, actionButton, linkButton } from '@backend/slack/blocks';
import { SlackNotificationsService } from '@backend/slack/notifications/slack_notifications.service';
import { ButtonAction } from '@backend/slack_interactions/interactions';
import { InjectQueue, OnQueueFailed, Processor } from '@nestjs/bull';
import { Injectable, Logger } from '@nestjs/common';
import { ChatCompletionType } from '@shared/completions';
import { GithubPullToken, IGithubPull, parsePullUrl } from '@shared/github';
import {
  ISuggestedEntry,
  SuggestedEntryState,
  SuggestedEntryToken,
  SuggestedEntryType,
} from '@shared/impacts';
import { NotificationType } from '@shared/notitifications';
import { IUser, OrganizationToken, UserToken } from '@shared/types';
import { Job, Queue } from 'bull';
import { reverse, sortBy } from 'lodash';
import { ChatCompletionMessageParam } from 'openai/resources';
import pluralize from 'pluralize';
import { In } from 'typeorm';

import { GithubService } from '../github.service';

export const PullRequestSuggestedEntryQueueName = 'PullRequestSuggestedEntry';

interface IJobData {
  suggestedEntryToken: SuggestedEntryToken;
  slackOrigin?: boolean;
  loadingMessageTimestamp?: string;
  loadingMessageChannel?: string;
}

@Injectable()
@Processor(PullRequestSuggestedEntryQueueName)
export class PullRequestSuggestedEntry {
  private readonly logger = new Logger(PullRequestSuggestedEntry.name);

  constructor(
    @InjectQueue(PullRequestSuggestedEntryQueueName)
    private readonly queue: Queue<IJobData>,
    private readonly chatCompletionService: ChatCompletionService,
    private readonly githubService: GithubService,
    private readonly impactsService: ImpactsService,
    private readonly slackNotificationsService: SlackNotificationsService,
  ) {}

  async create(
    tokens: GithubPullToken[],
    user: ISessionUserSnapshot,
    slackOrigin = false,
    loadingMessageTimestamp?: string,
    loadingMessageChannel?: string,
  ): Promise<ISuggestedEntry> {
    const githubPulls = await this.githubService.find({
      where: { token: In(tokens), userLogin: user.githubLogin },
    });
    const suggestedEntry = await this.impactsService.insertSuggestedEntry(
      user.token,
      {
        date: new Date(githubPulls[0].mergedDate),
        type: SuggestedEntryType.GITHUB_PULL_REQUEST,
        state: SuggestedEntryState.PENDING,
        githubPulls,
      },
    );
    await this.queue.add({
      suggestedEntryToken: suggestedEntry.token,
      slackOrigin,
      loadingMessageTimestamp,
      loadingMessageChannel,
    });
    return suggestedEntry;
  }

  @OnQueueFailed()
  async handleFailure(job: Job, error: Error) {
    this.logger.error(`Job failed: ${job.id}`);
    this.logger.error(error);
    if (job.data.suggestedEntryToken) {
      await this.impactsService.updateSuggestedEntry(
        job.data.suggestedEntryToken,
        {
          state: SuggestedEntryState.FAILED,
        },
      );
    }
  }

  @ProcessTraced()
  async process(job: Job<IJobData>) {
    const {
      suggestedEntryToken,
      slackOrigin,
      loadingMessageTimestamp,
      loadingMessageChannel,
    } = job.data;
    const suggestedEntry = await this.impactsService.getSuggestedEntry(
      suggestedEntryToken,
    );
    const userMessage = JSON.stringify(
      reverse(
        sortBy(suggestedEntry.githubPulls, 'additions').map((githubPull) => ({
          title: githubPull.title,
          description: githubPull.description,
          url: githubPull.url,
        })),
      ),
    );
    const messages: ChatCompletionMessageParam[] = [
      {
        role: 'system',
        content: `
          Summarize the work described into a short title and a short description with 1 to 4 bullet points.
          The work is described by the json file of pull requests.
          Ideally, group similar pull requests together.
          Use at most 2 bullets for each pull request.
          Include the url of each pull request in the description.
        `,
      },
      {
        role: 'user',
        content: userMessage,
      },
    ];
    try {
      const chatCompletion = await this.chatCompletionService.runImmediately(
        {
          userToken: suggestedEntry.user.token,
          organizationToken: suggestedEntry.user.organizationToken,
          type: ChatCompletionType.PULL_REQUEST_SUGGESTED_ENTRY,
        },
        messages,
        suggestedEntry.githubPulls,
        'gpt-4o',
      );
      const [titleLine, ...descriptionLines] =
        chatCompletion.response.split('\n');
      const description = sanitizeDescription(descriptionLines.join('\n'));
      const collaborators = await this.getCollaborators(
        suggestedEntry.githubPulls,
        suggestedEntry.user.organizationToken,
      );
      await this.impactsService.updateSuggestedEntry(suggestedEntry.token, {
        title: sanitizeString(titleLine),
        state: SuggestedEntryState.READY,
        description,
        chatCompletion,
        collaborators,
      });

      if (slackOrigin) {
        if (loadingMessageTimestamp) {
          await this.slackNotificationsService.deleteUserMessage(
            suggestedEntry.user,
            loadingMessageTimestamp,
          );
        }
        await this.sendReadyNotification(suggestedEntry);
      }
    } catch (error) {
      this.logger.error(error.message, error.stack);
      if (loadingMessageTimestamp && loadingMessageChannel) {
        await this.slackNotificationsService.updateUserMessage(
          suggestedEntry.user,
          loadingMessageChannel,
          loadingMessageTimestamp,
          new BlockBuilder()
            .mrkdwn(
              `🚨 Apologies, but something went wrong generating your Journal entry. Please try again.`,
            )
            .getBlocks(),
        );
      }
    }
  }

  async sendReadyNotification(suggestedEntry: ISuggestedEntry) {
    const text = `✅ Your Journal entry generated from ${
      suggestedEntry.githubPulls.length
    } pull ${pluralize(
      'request',
      suggestedEntry.githubPulls.length,
    )} is ready.`;

    const blocks = new BlockBuilder()
      .mrkdwn(text)
      .mrkdwn(createPullRequestSummary(suggestedEntry.githubPulls))
      .actions([
        actionButton(
          ButtonAction.CREATE_ENTRY,
          'Review and Submit',
          suggestedEntry.token,
          'primary',
        ),
        linkButton(journalSuggestionUrl(suggestedEntry.token)),
      ])
      .getBlocks();
    await this.slackNotificationsService.sendNotification(
      suggestedEntry.user,
      blocks,
      NotificationType.GITHUB_SUGGESTED_ENTRY_READY,
    );
  }

  private async getCollaborators(
    pulls: IGithubPull[],
    organizationToken: OrganizationToken,
  ) {
    const collaboratorMap = new Map<UserToken, IUser>();
    for (const pull of pulls) {
      const { collaborators } = await this.githubService.findPullRequestUsers(
        pull,
        organizationToken,
      );
      for (const collaborator of collaborators) {
        collaboratorMap.set(collaborator.token, collaborator);
      }
    }

    return Array.from(collaboratorMap.values());
  }
}

const createPullRequestSummary = (pulls: IGithubPull[]) => {
  const summaries = pulls.map((pull) => {
    const { repo, number } = parsePullUrl(pull.url);
    return `• ${pull.title} (${repo}#${number})`;
  });
  return summaries.join('\n');
};
