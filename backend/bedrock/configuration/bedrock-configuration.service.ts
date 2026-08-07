import { ICustomerUserSnapshot } from '@backend/auth/session_user';
import { DeactivationService } from '@backend/deactivation/deactivation.service';
import { FeaturesService } from '@backend/features/features.service';
import { formatDateRange } from '@backend/impacts/impact_entry.notifications';
import { JiraClient } from '@backend/jira/client/JiraClient';
import {
  GenerateBedrockReportJobData,
  GenerateBedrockReportScheduler,
} from '@backend/job_queues/GenerateBedrockReportScheduler';
import {
  SendBedrockReportJobData,
  SendBedrockReportScheduler,
} from '@backend/job_queues/SendBedrockReportScheduler';
import { BlockBuilder, linkButton } from '@backend/slack/blocks';
import { SlackNotificationsService } from '@backend/slack/notifications/slack_notifications.service';
import { UsersService } from '@backend/users/users.service';
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  BedrockBatchToken,
  BedrockConfigDebugReport,
  BedrockConfigDebugRunToken,
  BedrockEnrollmentUpdate,
  BedrockMechanism,
  BedrockReportSendMode,
  BedrockReportType,
  BedrockReportUpdate,
  BedrockRunOpts,
  BedrockRunToken,
  BedrockSummarySendMode,
  CreateBedrockBatchRequest,
  GetBedrockBatchesResponse,
  GetBedrockConfigurationResponse,
  IBedrockBatch,
  IBedrockChannelInfo,
  IBedrockConfigDebugRun,
  IBedrockEnrollment,
  IBedrockRun,
  IChannelInfo,
  MIN_TIME_BETWEEN_CHANNEL_REFRESH_MS,
  RunBedrockRequest,
} from '@shared/bedrock';
import { Feature } from '@shared/features';
import { IJiraDebugInfo } from '@shared/jira';
import { NotificationType } from '@shared/notitifications';
import { OrganizationToken, UserToken } from '@shared/types';
import { hasManager, primaryManagerTokenOf } from '@shared/users';
import { groupBy, pick, sampleSize, sortBy } from 'lodash';
import { Equal, FindOptionsRelations, In, Repository } from 'typeorm';

import { ChannelFetcher } from '../channels/ChannelFetcher';
import { SlackMessageLoader } from '../messages/SlackMessageLoader';
import { reportSummaryBlocks } from '../reports/BedrockReportPresenter';
import { IConversationReport, WorkIdentifier } from './WorkIdentifier';
import { BedrockBatch } from './bedrock-batch.entity';
import { BedrockConfigDebugRun } from './bedrock-config-debug-run.entity';
import { BedrockConfiguration } from './bedrock-configuration.entity';
import { BedrockEnrollment } from './bedrock-enrollment.entity';
import { BedrockRun } from './bedrock-run.entity';

const ENROLLMENT_DEFAULT_RELATIONS: FindOptionsRelations<BedrockEnrollment> = {
  user: true,
};

const CONFIGURATION_DEFAULT_RELATIONS: FindOptionsRelations<BedrockConfiguration> =
  {};

const RUN_DEFAULT_RELATIONS: FindOptionsRelations<BedrockRun> = {
  user: true,
};

export type BedrockSendResult = Pick<
  BedrockRun,
  'blocksSentAt' | 'journalSentAt'
>;

/**
 * The default number for the max number of users that can be enrolled.
 */
const DEFAULT_ENROLLMENT_LIMIT = 10;

@Injectable()
export class BedrockConfigurationService {
  private readonly logger = new Logger(BedrockConfigurationService.name);

  constructor(
    @InjectRepository(BedrockConfiguration)
    private readonly configurations: Repository<BedrockConfiguration>,
    @InjectRepository(BedrockEnrollment)
    private readonly enrollments: Repository<BedrockEnrollment>,
    @InjectRepository(BedrockBatch)
    private readonly batches: Repository<BedrockBatch>,
    @InjectRepository(BedrockRun)
    private readonly runs: Repository<BedrockRun>,
    private readonly channelFetcher: ChannelFetcher,
    private readonly scheduler: GenerateBedrockReportScheduler,
    private readonly sendScheduler: SendBedrockReportScheduler,
    private readonly usersService: UsersService,
    private readonly slackNotificationsService: SlackNotificationsService,
    private readonly featuresService: FeaturesService,
    @InjectRepository(BedrockConfigDebugRun)
    private readonly debugRuns: Repository<BedrockConfigDebugRun>,
    private readonly workIdentifier: WorkIdentifier,
    private readonly slackMessageLoader: SlackMessageLoader,
    private readonly jiraClient: JiraClient,
    private readonly deactivationService: DeactivationService,
  ) {}

  onModuleInit() {
    this.deactivationService.addDeactivator(
      async (userToken, organizationToken, entityManager) => {
        const enrollmentRepository =
          entityManager.getRepository(BedrockEnrollment);
        const enrollment = await enrollmentRepository.findOne({
          where: {
            organizationToken,
            userToken,
          },
        });
        if (enrollment) {
          this.logger.log(`Removing user ${userToken} from Bedrock enrollment`);
          await enrollmentRepository.softRemove(enrollment);
        }
      },
    );
  }

  async identifyWork(
    organizationToken: OrganizationToken,
    startDate: Date,
    endDate: Date,
    maxGleaningSteps: number,
  ): Promise<Record<string, IConversationReport>> {
    const config = await this.getOrCreateConfiguration(organizationToken);

    const oldest = `${startDate.getTime() / 1000}`;
    const latest = `${endDate.getTime() / 1000}`;

    const reports: Record<string, IConversationReport> = {};

    for (const channelId of config.channelIds) {
      const messages = await this.slackMessageLoader.loadMessages(
        channelId,
        organizationToken,
        oldest,
        latest,
      );
      reports[channelId] = await this.workIdentifier.process(
        messages,
        maxGleaningSteps,
      );
    }

    return reports;
  }

  async fetchJiraDebugInfo(
    organizationToken: OrganizationToken,
    startDate: Date,
    endDate: Date,
  ): Promise<IJiraDebugInfo> {
    const issues = await this.jiraClient.findJiraTickets(
      organizationToken,
      'Done',
      startDate,
      endDate,
    );

    const redactedTickets = issues.map((issue) => {
      return {
        ...issue,
        fields: {
          ...issue.fields,
          summary: 'REDACTED',
          description: 'REDACTED',
          project: {
            ...issue.fields.project,
            name: 'REDACTED',
          },
          parent: issue.fields.parent
            ? {
                ...issue.fields.parent,
                summary: 'REDACTED',
                description: 'REDACTED',
              }
            : issue.fields.parent,
        },
      };
    });

    const randomTickets = sampleSize(redactedTickets, 3);
    const info: IJiraDebugInfo = {
      ticketCount: issues.length,
      startDate,
      endDate,
      ticketStatesSeen: [
        ...new Set(
          issues.map((i) => i.fields.status?.name).filter((s) => !!s),
        ).values(),
      ],
      assigneeEmailsSeen: [
        ...new Set(
          issues
            .map((i) => i.fields.assignee?.emailAddress)
            .filter((email) => !!email),
        ),
      ],
      randomTickets,
    };

    return info;
  }

  async fetchDebugReport(
    organizationToken: OrganizationToken,
    token: BedrockConfigDebugRunToken,
  ): Promise<IBedrockConfigDebugRun | null> {
    return await this.debugRuns.findOne({
      where: {
        organizationToken,
        token,
      },
    });
  }

  async fetchDebugReports(
    organizationToken: OrganizationToken,
  ): Promise<IBedrockConfigDebugRun[]> {
    return await this.debugRuns.find({
      where: {
        organizationToken,
      },
      order: {
        createdDate: 'DESC',
      },
    });
  }

  async saveBedrockDebugReport(
    report: BedrockConfigDebugReport,
    organizationToken: OrganizationToken,
    startDate: Date,
    endDate: Date,
  ) {
    await this.debugRuns.save({
      token: BedrockConfigDebugRun.generateToken(),
      organizationToken,
      report,
      startDate,
      endDate,
    });
  }

  async updateEnrollment(
    organizationToken: OrganizationToken,
    userToken: UserToken,
    { jiraName, linearName }: BedrockEnrollmentUpdate,
  ) {
    const enrollment = await this.enrollments.findOne({
      where: {
        organizationToken: Equal(organizationToken),
        userToken: Equal(userToken),
      },
    });
    if (!enrollment) {
      return;
    }

    const normalized = {
      jiraName: jiraName?.trim() === '' ? null : jiraName?.trim(),
      linearName: linearName?.trim() === '' ? null : linearName?.trim(),
    };

    const updated: IBedrockEnrollment = {
      ...enrollment,
      ...normalized,
    };

    await this.enrollments.save(updated);
  }

  async scribePageEnabled(
    currentUser: ICustomerUserSnapshot,
  ): Promise<boolean> {
    const flagEnabled = await this.featuresService.booleanValue(
      Feature.SCRIBE_PAGE_ENABLED,
      currentUser.organizationToken,
    );
    if (!flagEnabled) {
      return false;
    }

    const reportTokens = await this.usersService.getReportTokens(
      currentUser.token,
      currentUser.organizationToken,
    );

    return await this.enrollments.exists({
      where: {
        userToken: In([currentUser.token, ...reportTokens]),
      },
    });
  }

  async sendIndividualSummary(
    organizationToken: OrganizationToken,
    batchToken: BedrockBatchToken,
    sendMode: BedrockSummarySendMode,
    runToken?: BedrockRunToken,
  ) {
    const batch = await this.batches.findOne({
      where: {
        organizationToken: Equal(organizationToken),
        token: Equal(batchToken),
      },
    });

    if (!batch) {
      throw new BadRequestException();
    }

    const startDate = new Date(
      Math.floor(parseFloat(batch.jobData.oldest) * 1000),
    );
    const endDate = new Date(
      Math.floor(parseFloat(batch.jobData.latest) * 1000),
    );

    const runs = await this.runs.find({
      where: {
        organizationToken: Equal(organizationToken),
        batch: { token: Equal(batchToken) },
        token: runToken ? Equal(runToken) : undefined,
      },
      relations: {
        user: true,
      },
    });

    if (runs.some((r) => !r.report)) {
      throw new BadRequestException();
    }

    const filteredRuns = runs.filter(
      (r) =>
        sendMode === BedrockSummarySendMode.FORCE || !r.individualSummarySentAt,
    );

    for (const run of filteredRuns) {
      // We don't support sending notifications for BASIC reports
      if (run.report.type === BedrockReportType.BASIC) {
        throw new BadRequestException();
      }

      if (run.report.output.work_items.length === 0) {
        run.individualSummarySentAt = new Date();
        continue;
      }

      const builder = new BlockBuilder();
      builder.header(`Your Weekly Summary`);
      builder.mrkdwn(
        `${formatDateRange(startDate, endDate)}\nPrepared by Flint Scribe`,
      );
      for (const item of run.report.output.work_items) {
        builder.concat(reportSummaryBlocks(item, item.sources));
      }
      builder.actions([
        linkButton(`${process.env.FLINT_WEB_URL}/journal`, 'View in Flint'),
      ]);

      await this.slackNotificationsService.sendNotification(
        run.user,
        builder.getBlocks(),
        NotificationType.FLINT_SCRIBE_WEEKLY_INDIVIDUAL_REPORT,
      );
      run.individualSummarySentAt = new Date();
    }
    await this.runs.save(filteredRuns);
  }

  async sendManagerSummary(
    organizationToken: OrganizationToken,
    batchToken: BedrockBatchToken,
    sendMode: BedrockSummarySendMode,
    runToken?: BedrockRunToken,
  ) {
    const batch = await this.batches.findOne({
      where: {
        organizationToken: Equal(organizationToken),
        token: Equal(batchToken),
      },
    });

    if (!batch) {
      throw new BadRequestException();
    }

    const startDate = new Date(
      Math.floor(parseFloat(batch.jobData.oldest) * 1000),
    );
    const endDate = new Date(
      Math.floor(parseFloat(batch.jobData.latest) * 1000),
    );

    const runs = await this.runs.find({
      where: {
        organizationToken: Equal(organizationToken),
        batch: { token: Equal(batchToken) },
        token: runToken ? Equal(runToken) : undefined,
      },
      relations: {
        user: true,
      },
    });

    if (runs.some((r) => !r.report)) {
      throw new BadRequestException();
    }

    const runsByManager = groupBy(
      runs.filter((r) => hasManager(r.user)),
      (r) => primaryManagerTokenOf(r.user),
    );
    for (const managerToken of Object.keys(runsByManager) as UserToken[]) {
      const manager = await this.usersService.getOrganizationUser(
        managerToken,
        organizationToken,
      );
      if (!manager) {
        continue;
      }

      const runs = runsByManager[managerToken].filter(
        (r) =>
          sendMode === BedrockSummarySendMode.FORCE || !r.managerSummarySentAt,
      );
      if (runs.length === 0) {
        continue;
      }
      for (const run of runs) {
        // We don't support sending notifications for BASIC reports
        if (run.report.type === BedrockReportType.BASIC) {
          throw new BadRequestException();
        }
        const builder = new BlockBuilder();

        builder.header(`Weekly Summary for ${run.user.name}`);
        builder.mrkdwn(
          `${formatDateRange(startDate, endDate)}\nPrepared by Flint Scribe`,
        );
        for (const item of run.report.output.work_items) {
          builder.concat(reportSummaryBlocks(item, item.sources));
        }
        builder.actions([
          linkButton(
            `${process.env.FLINT_WEB_URL}/team/${run.user.token}/journal`,
            'View in Flint',
          ),
        ]);
        run.managerSummarySentAt = new Date();
        await this.slackNotificationsService.sendNotification(
          manager,
          builder.getBlocks(),
          NotificationType.FLINT_SCRIBE_WEEKLY_MANAGER_REPORT,
        );
      }
      await this.runs.save(runs);
    }
  }

  async createBatch(
    organizationToken: OrganizationToken,
    { startDate, endDate, targetUserTokens, type }: CreateBedrockBatchRequest,
  ) {
    const enrolled = await this.getEnrolledUsers(organizationToken);
    const filteredEnrollments = targetUserTokens
      ? enrolled.filter((enrolled) =>
          targetUserTokens.includes(enrolled.user.token),
        )
      : enrolled;

    const jobData: BedrockBatch['jobData'] = {
      organizationToken,
      oldest: `${startDate.getTime() / 1000}`,
      latest: `${endDate.getTime() / 1000}`,
      type,
    };

    const batch = await this.batches.save({
      token: BedrockBatch.generateToken(),
      organizationToken,
      jobData,
      startDate,
      endDate,
      type,
    });

    const runsToCreate: BedrockRun[] = filteredEnrollments.map(
      (enrollment): BedrockRun =>
        this.runs.create({
          token: BedrockRun.generateToken(),
          organizationToken,
          batch: { token: batch.token },
          user: { token: enrollment.user.token },
        }),
    );
    await this.runs.save(runsToCreate);
  }

  async getBedrockRun(
    organizationToken: OrganizationToken,
    batchToken: BedrockBatchToken,
    runToken: BedrockRunToken,
  ): Promise<IBedrockRun> {
    const run = await this.runs.findOne({
      where: {
        organizationToken,
        batch: { token: batchToken },
        token: Equal(runToken),
      },
    });
    if (!run) {
      throw new NotFoundException();
    }
    return run;
  }

  async getBedrockBatch(
    organizationToken: OrganizationToken,
    token: BedrockBatchToken,
  ): Promise<IBedrockBatch | null> {
    return await this.batches.findOne({
      where: {
        organizationToken: Equal(organizationToken),
        token: Equal(token),
      },
    });
  }

  async getBedrockBatches(
    organizationToken: OrganizationToken,
  ): Promise<GetBedrockBatchesResponse> {
    const batches = await this.batches.find({
      where: {
        organizationToken,
      },
      relations: {
        runs: true,
      },
      order: {
        createdDate: 'DESC',
      },
    });

    return {
      batches: batches.map((batch: BedrockBatch) => ({
        ...batch,
        totalRuns: batch.runs.length,
        totalSent: batch.runs.filter((r) => r.journalSentAt ?? r.blocksSentAt)
          .length,
      })),
    };
  }

  async prepareBedrockBatch(
    organizationToken: OrganizationToken,
    batchToken: BedrockBatchToken,
    runOpts: BedrockRunOpts,
    mechanism: BedrockMechanism,
  ) {
    const batch = await this.batches.findOne({
      where: {
        organizationToken,
        token: Equal(batchToken),
      },
    });
    if (!batch) {
      throw new NotFoundException();
    }
    const runs = await this.runs.find({
      where: {
        organizationToken,
        batch: { token: batch.token },
      },
    });

    // Refresh channels prior to running a batch.
    await this.refreshEligibleChannels(organizationToken, false);

    await this.scheduler.addJob(toJobData(batch, runs, runOpts, [mechanism]));
  }

  async prepareBedrockRun(
    organizationToken: OrganizationToken,
    batchToken: BedrockBatchToken,
    runToken: BedrockRunToken,
    runOpts: BedrockRunOpts,
    mechanism: BedrockMechanism,
  ) {
    const batch = await this.batches.findOne({
      where: {
        organizationToken,
        token: Equal(batchToken),
      },
    });
    if (!batch) {
      throw new NotFoundException();
    }

    const run = await this.runs.findOne({
      where: {
        organizationToken,
        batch: { token: batch.token },
        token: Equal(runToken),
      },
    });
    if (!run) {
      throw new NotFoundException();
    }

    // Refresh channels prior to running a batch.
    await this.refreshEligibleChannels(organizationToken, false);

    await this.scheduler.addJob(toJobData(batch, [run], runOpts, [mechanism]));
  }

  async clearPrompt(
    organizationToken: OrganizationToken,
    batchToken: BedrockBatchToken,
    runToken?: BedrockRunToken,
  ) {
    const runs = await this.runs.find({
      where: {
        organizationToken: Equal(organizationToken),
        batch: { token: Equal(batchToken) },
        token: runToken ? Equal(runToken) : undefined,
      },
    });
    for (const run of runs) {
      run.prompt = null;
    }
    await this.runs.save(runs);
  }

  async sendBedrockBatch(
    organizationToken: OrganizationToken,
    batchToken: BedrockBatchToken,
    mechanism: BedrockMechanism,
    sendMode: BedrockReportSendMode,
  ) {
    const data: SendBedrockReportJobData = {
      organizationToken,
      batchToken,
      mechanisms: [mechanism],
      sendMode,
    };
    await this.sendScheduler.addJob(data);
  }

  async sendBedrockRun(
    organizationToken: OrganizationToken,
    batchToken: BedrockBatchToken,
    runToken: BedrockRunToken,
    mechanism: BedrockMechanism,
    sendMode: BedrockReportSendMode,
  ) {
    const run = await this.runs.findOne({
      where: {
        organizationToken,
        batch: { token: batchToken },
        token: Equal(runToken),
      },
    });
    if (!run) {
      throw new NotFoundException();
    }
    const data: SendBedrockReportJobData = {
      organizationToken,
      batchToken,
      runTokens: [runToken],
      mechanisms: [mechanism],
      sendMode,
    };
    await this.sendScheduler.addJob(data);
  }

  async getRunsByBatch(
    organizationToken: OrganizationToken,
    batchToken: BedrockBatchToken,
    runTokens?: BedrockRunToken[],
  ): Promise<IBedrockRun[]> {
    const runs = await this.runs.find({
      where: {
        organizationToken,
        batch: { token: Equal(batchToken) },
        token: runTokens ? In(runTokens) : undefined,
      },
      relations: RUN_DEFAULT_RELATIONS,
      order: { user: { name: 'ASC' } },
    });

    return runs;
  }

  async getRunsByToken(
    organizationToken: OrganizationToken,
    runTokens: BedrockRunToken[],
  ): Promise<BedrockRun[]> {
    return await this.runs.find({
      where: {
        organizationToken,
        token: In(runTokens),
      },
      relations: RUN_DEFAULT_RELATIONS,
    });
  }

  async updateRunSends(
    organizationToken: OrganizationToken,
    updates: Record<BedrockRunToken, BedrockSendResult>,
  ) {
    const runs = await this.runs.find({
      where: {
        organizationToken,
        token: In(Object.keys(updates)),
      },
    });
    const updated = runs.map((run) => ({
      ...run,
      ...pick(
        updates[run.token],
        'journalSentAt',
        'blocksSentAt',
        'managerSummarySentAt',
      ),
    }));

    await this.runs.save(updated);
  }

  async updateRunPreparedData(
    organizationToken: OrganizationToken,
    updates: Record<BedrockRunToken, BedrockReportUpdate>,
  ) {
    const runs = await this.runs.find({
      where: {
        organizationToken,
        token: In(Object.keys(updates)),
      },
    });
    const updated = runs.map((run) => ({
      ...run,
      ...pick(
        updates[run.token],
        'journal',
        'blocks',
        'raw',
        'report',
        'prompt',
        'userMessagesSeen',
        'messagesSeen',
        'pullRequestsSeen',
        'completeTicketsSeen',
        'managerSummaryBlocks',
      ),
      lastRun: new Date(),
    }));

    await this.runs.save(updated);
  }

  async runBedrock(
    organizationToken: OrganizationToken,
    {
      maxEntryCount,
      suggestedEntryCount,
      mechanism,
      startDate,
      endDate,
      targetUserTokens,
      adjacentMessageCount,
      type,
    }: RunBedrockRequest,
  ) {
    const enrolled = await this.getEnrolledUsers(organizationToken);
    const filteredEnrollments = targetUserTokens
      ? enrolled.filter((enrolled) =>
          targetUserTokens.includes(enrolled.user.token),
        )
      : enrolled;
    const job: GenerateBedrockReportJobData = {
      organizationToken,
      targetUserTokens: filteredEnrollments.map(
        (enrollment) => enrollment.user.token,
      ),
      oldest: `${startDate.getTime() / 1000}`,
      latest: `${endDate.getTime() / 1000}`,
      mechanisms: [mechanism],
      maxEntryCount,
      suggestedEntryCount,
      adjacentMessageCount,
      type,
    };
    await this.scheduler.addJob(job);
  }

  async getEnrolledUsers(
    organizationToken: OrganizationToken,
  ): Promise<IBedrockEnrollment[]> {
    const configuration = await this.getOrCreateConfiguration(
      organizationToken,
    );

    return await this.enrollments.find({
      where: { configuration: { token: configuration.token } },
      relations: ENROLLMENT_DEFAULT_RELATIONS,
    });
  }

  async getEnrollmentsByUser(
    organizationToken: OrganizationToken,
    userTokens: UserToken[],
  ): Promise<IBedrockEnrollment[]> {
    const configuration = await this.getOrCreateConfiguration(
      organizationToken,
    );
    return await this.enrollments.find({
      where: {
        configuration: { token: configuration.token },
        userToken: In(userTokens),
      },
      relations: ENROLLMENT_DEFAULT_RELATIONS,
    });
  }

  async enrollUser(
    userToken: UserToken,
    organizationToken: OrganizationToken,
  ): Promise<void> {
    const configuration = await this.getOrCreateConfiguration(
      organizationToken,
    );
    const enrollments = await this.enrollments.find({
      where: {
        configuration: { token: configuration.token },
      },
    });

    if (configuration.enrollmentLimit < enrollments.length + 1) {
      throw new BadRequestException();
    }
    await this.enrollments.insert({
      token: BedrockEnrollment.generateToken(),
      organizationToken,
      userToken,
      configuration: { token: configuration.token },
      enrolledAt: () => 'NOW()',
    });
  }

  async deleteEnrolledUser(
    userToken: UserToken,
    organizationToken: OrganizationToken,
  ): Promise<void> {
    const enrollment = await this.enrollments.findOne({
      where: {
        organizationToken,
        userToken,
      },
    });
    if (enrollment) {
      await this.enrollments.softRemove(enrollment);
    }
  }

  async refreshEligibleChannels(
    organizationToken: OrganizationToken,
    force: boolean,
  ): Promise<void> {
    console.log('Scheduling refresh:', organizationToken);
    await this.channelFetcher.scheduleDatabaseRefresh(
      organizationToken,
      force ? -1 : MIN_TIME_BETWEEN_CHANNEL_REFRESH_MS,
    );
  }

  async channelInfo(
    organizationToken: OrganizationToken,
  ): Promise<IBedrockChannelInfo> {
    return await this.channelFetcher.getChannelInfo(organizationToken);
  }

  async eligibleChannels(
    organizationToken: OrganizationToken,
  ): Promise<Array<{ name: string; id: string }>> {
    const configuration = await this.getOrCreateConfiguration(
      organizationToken,
    );
    const allChannels = await this.channelFetcher.fetchAll(organizationToken);
    return sortBy(
      Object.values(allChannels)
        .filter((channel) => !configuration.channelIds.includes(channel.id))
        .map((channel) => ({ name: channel.name, id: channel.id })),
      'name',
    );
  }

  async addChannels(
    organizationToken: OrganizationToken,
    channelIds: string[],
  ) {
    const allChannels = await this.channelFetcher.fetchAll(organizationToken);
    const unknownChannelIds = channelIds.filter((id) => !allChannels[id]);
    if (unknownChannelIds.length > 0) {
      throw new BadRequestException(
        `received unknown channel ids: ${unknownChannelIds.join(', ')}`,
      );
    }
    const config = await this.getOrCreateConfiguration(organizationToken);
    const filteredChannelIds = channelIds.filter(
      (id) => !config.channelIds.includes(id),
    );
    config.channelIds.push(...filteredChannelIds);
    await this.configurations.save(config);
  }

  async deleteChannel(organizationToken: OrganizationToken, channelId: string) {
    const config = await this.getOrCreateConfiguration(organizationToken);
    config.channelIds = config.channelIds.filter((id) => id !== channelId);
    await this.configurations.save(config);
  }

  async getEnrolledChannels(
    organizationToken: OrganizationToken,
  ): Promise<IChannelInfo[]> {
    const configuration = await this.getOrCreateConfiguration(
      organizationToken,
    );
    const allChannels = await this.channelFetcher.fetchAll(organizationToken);
    const channels = configuration.channelIds.map(
      (channelId): IChannelInfo =>
        allChannels[channelId]
          ? {
              id: channelId,
              state: 'active',
              name: allChannels[channelId].name,
            }
          : {
              id: channelId,
              state: 'invalid',
              name: channelId,
            },
    );

    return channels;
  }

  async getConfigurationResponse(
    organizationToken: OrganizationToken,
  ): Promise<GetBedrockConfigurationResponse> {
    const configuration = await this.getOrCreateConfiguration(
      organizationToken,
    );
    const channels = configuration.channelIds.map(
      (channelId): IChannelInfo => ({
        id: channelId,
        state: 'active',
        name: channelId,
      }),
    );

    return {
      configuration,
      enrolledChannelCount: configuration.channelIds.length,
      channels,
    };
  }

  async getOrCreateConfiguration(
    organizationToken: OrganizationToken,
  ): Promise<BedrockConfiguration> {
    let configuration = await this.configurations.findOne({
      where: { organizationToken },
      relations: CONFIGURATION_DEFAULT_RELATIONS,
    });
    if (!configuration) {
      configuration = await this.createConfiguration(organizationToken);
    }
    return configuration;
  }

  private async createConfiguration(
    organizationToken: OrganizationToken,
  ): Promise<BedrockConfiguration> {
    const token = BedrockConfiguration.generateToken();
    await this.configurations.insert({
      token,
      organizationToken,
      enrollmentLimit: DEFAULT_ENROLLMENT_LIMIT,
    });
    return await this.configurations.findOne({
      where: { token, organizationToken },
      relations: CONFIGURATION_DEFAULT_RELATIONS,
    });
  }
}

const toJobData = (
  batch: BedrockBatch,
  runs: BedrockRun[],
  runOpts: BedrockRunOpts,
  mechanisms: BedrockMechanism[],
): GenerateBedrockReportJobData => ({
  ...batch.jobData,
  ...runOpts,
  type: batch.type,
  runTokens: runs.map((r) => r.token),
  mechanisms,
  oldest: batch.startDate
    ? `${batch.startDate.getTime() / 1000}`
    : batch.jobData.oldest,
  latest: batch.endDate
    ? `${batch.endDate.getTime() / 1000}`
    : batch.jobData.latest,
});
