import { ProcessTraced } from '@backend/common/bull';
import {
  CreateJournalEntryJobData,
  CreateJournalEntryScheduler,
} from '@backend/job_queues/CreateJournalEntryScheduler';
import {
  GenerateBedrockReportJobData,
  GenerateBedrockReportQueueName,
} from '@backend/job_queues/GenerateBedrockReportScheduler';
import { OrganizationsService } from '@backend/organizations/organizations.service';
import { SlackNotificationsService } from '@backend/slack/notifications/slack_notifications.service';
import { OnQueueFailed, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import {
  BedrockMechanism,
  BedrockReportUpdate,
  BedrockRunToken,
  IBedrockRun,
} from '@shared/bedrock';
import { exhaustiveCheck } from '@shared/exhaustiveCheck';
import { NotificationType } from '@shared/notitifications';
import { UserToken } from '@shared/types';
import { Job } from 'bull';

import { IBedrockReport } from './IBedrockReport';
import { BedrockService } from './bedrock.service';
import { BedrockConfigurationService } from './configuration/bedrock-configuration.service';
import {
  BedrockReportPresenter,
  IUserRunInfo,
} from './reports/BedrockReportPresenter';

@Processor(GenerateBedrockReportQueueName)
export class GenerateBedrockReportWorker {
  private readonly logger = new Logger(GenerateBedrockReportWorker.name);

  constructor(
    private readonly bedrockService: BedrockService,
    private readonly bedrockConfigurationService: BedrockConfigurationService,
    private readonly slackNotificationsService: SlackNotificationsService,
    private readonly createJournalEntryScheduler: CreateJournalEntryScheduler,
    private readonly bedrockReportPresenter: BedrockReportPresenter,
    private readonly organizationsService: OrganizationsService,
  ) {}

  @ProcessTraced()
  async process(job: Job<GenerateBedrockReportJobData>) {
    const {
      organizationToken,
      oldest,
      latest,
      targetUserTokens,
      mechanisms,
      maxEntryCount,
      suggestedEntryCount,
      adjacentMessageCount,
      type,
      runTokens,
      minimumRequiredMessagesPerReport,
    } = job.data;

    if (runTokens) {
      await this.processRunTokens(job.data);
      return;
    }

    const enrolled = await this.bedrockConfigurationService.getEnrolledUsers(
      organizationToken,
    );
    const filteredEnrollments = targetUserTokens
      ? enrolled.filter((enrolled) =>
          targetUserTokens.includes(enrolled.user.token),
        )
      : enrolled;
    const startDate = new Date(Math.floor(parseFloat(oldest) * 1000));
    const endDate = new Date(Math.floor(parseFloat(latest) * 1000));
    const summaries = await this.bedrockService.generateSummariesOfWork({
      startDate,
      endDate,
      organizationToken,
      userTokens: filteredEnrollments.map(
        (enrollment) => enrollment.user.token,
      ),
      maxEntryCount,
      suggestedEntryCount,
      adjacentMessageCount,
      type,
      minimumRequiredMessagesPerReport,
    });

    for (const { user, response } of summaries) {
      const { report } = response;
      for (const mechanism of mechanisms) {
        await this.handleSummaryOfWork(
          mechanism,
          {
            startDate,
            endDate,
            user,
          },
          report,
        );
      }
    }
  }

  async processRunTokens(data: GenerateBedrockReportJobData) {
    const {
      organizationToken,
      oldest,
      latest,
      maxEntryCount,
      suggestedEntryCount,
      adjacentMessageCount,
      minimumRequiredMessagesPerReport,
      type,
      runTokens,
      mechanisms,
      savePrompt,
    } = data;
    const startDate = new Date(Math.floor(parseFloat(oldest) * 1000));
    const endDate = new Date(Math.floor(parseFloat(latest) * 1000));

    const userTokens: UserToken[] = [];
    const runs = await this.bedrockConfigurationService.getRunsByToken(
      organizationToken,
      runTokens,
    );
    userTokens.push(...runs.map((r) => r.user.token));

    const runsByUser: Record<UserToken, IBedrockRun> = {};
    for (const run of runs) {
      runsByUser[run.user.token] = run;
    }

    const summaries = await this.bedrockService.generateSummariesOfWork({
      startDate,
      endDate,
      organizationToken,
      userTokens,
      maxEntryCount,
      suggestedEntryCount,
      adjacentMessageCount,
      type,
      minimumRequiredMessagesPerReport,
    });

    const updates: Record<BedrockRunToken, BedrockReportUpdate> = {};
    for (const { user, response } of summaries) {
      const run = runsByUser[user.token];
      if (!run) {
        this.logger.error(`orphaned bedrock run for user ${user.token}`);
        continue;
      }

      const { report, prompt, statistics } = response;
      if (!updates[run.token]) {
        updates[run.token] = {
          raw: JSON.stringify(report.output),
          prompt: savePrompt ? prompt : null,
          report,
          ...statistics,
        };
      }
      const info: IUserRunInfo = {
        user,
        startDate,
        endDate,
      };

      for (const mechanism of mechanisms) {
        switch (mechanism) {
          case 'journal': {
            const journal = await this.bedrockReportPresenter.toJournal(
              info,
              report,
            );
            updates[run.token].journal = journal;
            break;
          }
          case 'dm':
            updates[run.token].blocks =
              await this.bedrockReportPresenter.toBlocks(info, report);
            break;
          default:
            exhaustiveCheck(mechanism);
        }
      }
    }
    await this.bedrockConfigurationService.updateRunPreparedData(
      organizationToken,
      updates,
    );
  }

  async handleSummaryOfWork(
    mechanism: BedrockMechanism,
    info: IUserRunInfo,
    report: IBedrockReport,
  ) {
    if (mechanism === 'journal') {
      const journalSpecs = await this.bedrockReportPresenter.toJournal(
        info,
        report,
      );
      const jobs: CreateJournalEntryJobData[] = journalSpecs.map(
        (spec): CreateJournalEntryJobData => ({
          userToken: info.user.token,
          impact: {
            organizationToken: info.user.organizationToken,
            title: spec.title,
            descriptionMarkdown: spec.descriptionMarkdown,
            date: spec.date,
            isPublic: false,
          },
        }),
      );
      await this.createJournalEntryScheduler.addJobs(jobs);
    } else if (mechanism === 'dm') {
      const blocks = await this.bedrockReportPresenter.toBlocks(info, report);
      await this.slackNotificationsService.sendNotification(
        info.user,
        blocks,
        NotificationType.SUMMARY_OF_WORK_PREVIEW,
      );
    }
  }

  @OnQueueFailed()
  async handleFailure(job: Job, error: Error) {
    this.logger.error(`Job failed: ${job.id}`);
    this.logger.error(error);
    this.logger.error(error.stack);
  }
}
