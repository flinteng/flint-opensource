import {
  CreateJournalEntryJobData,
  CreateJournalEntryScheduler,
} from '@backend/job_queues/CreateJournalEntryScheduler';
import { SlackNotificationsService } from '@backend/slack/notifications/slack_notifications.service';
import { UsersService } from '@backend/users/users.service';
import { Injectable } from '@nestjs/common';
import {
  BedrockJournalSpec,
  BedrockMechanism,
  BedrockRunToken,
  IBedrockRun,
} from '@shared/bedrock';
import { NotificationType } from '@shared/notitifications';
import { IUser } from '@shared/types';
import { hasManager } from '@shared/users';
import { KnownBlock } from '@slack/types';

import { IBedrockReport } from '../IBedrockReport';
import { BedrockReportPresenter } from './BedrockReportPresenter';

export interface IUserRunInfo {
  startDate: Date;
  endDate: Date;
  user: IUser;
}

@Injectable()
export class BedrockReportSender {
  constructor(
    private readonly createJournalEntryScheduler: CreateJournalEntryScheduler,
    private readonly slackNotificationsService: SlackNotificationsService,
    private readonly presenter: BedrockReportPresenter,
    private readonly usersService: UsersService,
  ) {}

  async send(
    info: IUserRunInfo,
    report: IBedrockReport,
    mechanism: BedrockMechanism,
  ) {
    switch (mechanism) {
      case 'dm':
        return await this.sendBlocks(
          info.user,
          await this.presenter.toBlocks(info, report),
        );
      case 'journal':
        return await this.createJournals({
          user: info.user,
          specs: await this.presenter.toJournal(info, report),
        });
    }
  }

  async sendPrepared(run: IBedrockRun, mechanism: BedrockMechanism) {
    switch (mechanism) {
      case 'dm':
        return await this.sendBlocks(run.user, run.blocks);
      case 'journal':
        return await this.createJournals({
          user: run.user,
          specs: run.journal,
          bedrockRunToken: run.token,
        });
    }
  }

  async sendBlocks(user: IUser, blocks: KnownBlock[]) {
    await this.slackNotificationsService.sendNotification(
      user,
      blocks,
      NotificationType.SUMMARY_OF_WORK_PREVIEW,
    );
  }

  async sendManagerSummary(user: IUser, managerSummaryBlocks: KnownBlock[]) {
    if (!hasManager(user)) {
      return;
    }
    const manager = await this.usersService.getPrimaryManagerOf(user);
    if (!manager) {
      return;
    }

    if (!managerSummaryBlocks) {
      return;
    }

    await this.slackNotificationsService.sendNotification(
      manager,
      managerSummaryBlocks,
      NotificationType.FLINT_SCRIBE_WEEKLY_MANAGER_REPORT,
    );
  }

  async createJournals({
    user,
    specs,
    bedrockRunToken,
  }: {
    user: IUser;
    specs: BedrockJournalSpec[];
    bedrockRunToken?: BedrockRunToken;
  }) {
    const jobs: CreateJournalEntryJobData[] = specs.map(
      (spec): CreateJournalEntryJobData => ({
        userToken: user.token,
        impact: {
          organizationToken: user.organizationToken,
          title: spec.title,
          descriptionMarkdown: spec.descriptionMarkdown,
          date: spec.date,
          isPublic: false,
          bedrockRunToken,
        },
        silent: true,
      }),
    );

    await this.createJournalEntryScheduler.addJobs(jobs);
  }
}
