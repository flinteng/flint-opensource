import { CommentsService } from '@backend/comments/comments.service';
import { FeaturesService } from '@backend/features/features.service';
import { FeedbackService } from '@backend/feedback/feedback.service';
import { OrganizationsService } from '@backend/organizations/organizations.service';
import { internalMetaLinks } from '@backend/slack/internalMetaLinks';
import { SlackNotificationsService } from '@backend/slack/notifications/slack_notifications.service';
import { TeamService } from '@backend/team/team.service';
import { UsersService } from '@backend/users/users.service';
import { Injectable, Logger } from '@nestjs/common';
import { DAY_IN_MILLISECONDS } from '@shared/constants';
import { Feature } from '@shared/features';
import {
  IImpact,
  IManagerImpactSummary,
  IManagerImpactSummaryMetrics,
  IManagerImpactSummaryOverflowMetrics,
  ImpactToken,
} from '@shared/impacts';
import { NotificationStatus } from '@shared/notitifications';
import {
  ManagerVisibleFeedbackVisibility,
  OrganizationToken,
  UserToken,
} from '@shared/types';
import { uniqBy } from 'lodash';

import { ImpactEntryNotifications } from './impact_entry.notifications';
import { ImpactsService } from './impacts.service';

interface GatheredData {
  newImpactEntries: Map<ImpactToken, IImpact>;
  newFeedbackCountByImpact: Map<ImpactToken, number>;
  newCommentCountByImpact: Map<ImpactToken, number>;
}

// MANAGER_WEEKLY_SUMMARY_ENTRIES is the number of "full" entries to include in the
// manager weekly summary.
const MANAGER_WEEKLY_SUMMARY_ENTRIES = 20;
@Injectable()
export class ImpactsSummaryService {
  private readonly logger = new Logger(ImpactsSummaryService.name);
  constructor(
    private readonly impactsService: ImpactsService,
    private readonly notifications: ImpactEntryNotifications,
    private readonly organizationsService: OrganizationsService,
    private readonly usersService: UsersService,
    private readonly feedbackService: FeedbackService,
    private readonly commentsService: CommentsService,
    private readonly featuresService: FeaturesService,
    private readonly slackNotificationsService: SlackNotificationsService,
    private readonly teamService: TeamService,
  ) {}

  async sendOrganizationManagerWeeklySummary() {
    this.logger.log('Sending manager weekly summaries.');
    // The time period we use to look up impact entries and their interaction
    // data. Where the data (X) is new in the period, i.e. `toDate` > X.createdAt >= `fromDate`.
    const fromDate = new Date(Date.now() - DAY_IN_MILLISECONDS * 7);
    fromDate.setHours(0, 0, 0, 0);

    const toDate = new Date(Date.now());
    toDate.setHours(0, 0, 0, 0);

    let attempts = 0;
    let currentResults = 0;
    let skip = 0;
    do {
      const organizations = await this.organizationsService.findWhere(
        skip,
        1000,
        {
          sandboxMode: false,
        },
      );
      currentResults = organizations.results.length;
      skip += organizations.results.length;

      for (const organization of organizations.results) {
        const journalEnabled = await this.featuresService.booleanValue(
          Feature.JOURNAL,
          organization.token,
        );
        if (!organization.activationDate || !journalEnabled) {
          continue;
        }
        this.logger.log(
          `Preparing manager weekly summary for ${organization.token}`,
        );
        await this.sendManagerWeeklySummary(
          organization.token,
          fromDate,
          toDate,
        );
      }
      attempts++;
    } while (currentResults > 0 && attempts < 500);
  }

  async sendManagerWeeklySummary(
    organizationToken: OrganizationToken,
    fromDate: Date,
    toDate: Date,
  ) {
    const organization = await this.organizationsService.getByToken(
      organizationToken,
    );
    const teams = await this.teamService.getTeams(organizationToken);
    const managers = teams
      .map((team) => team.manager)
      .filter((manager) => !!manager);
    let total = 0;
    let sent = 0;
    for (const manager of managers) {
      if (!manager?.sendManagerWeeklyImpactTrackerSummary) {
        continue;
      }
      const summary = await this.generateManagerWeeklySummary(
        organizationToken,
        manager.token,
        fromDate,
        toDate,
        MANAGER_WEEKLY_SUMMARY_ENTRIES,
      );
      if (!summary) {
        continue;
      }

      const notification = await this.notifications.sendManagerWeeklySummary(
        manager,
        summary,
      );
      if (notification) {
        total++;
        if (notification.status === NotificationStatus.SENT) {
          sent++;
        }
      }
    }

    if (sent > 0) {
      this.slackNotificationsService.sendInternalNotification(
        `Sent ${sent} of ${total} weekly manager summaries [${internalMetaLinks(
          {
            organization,
          },
        )}]`,
      );
    }
  }

  async generateManagerWeeklySummary(
    organizationToken: OrganizationToken,
    managerToken: UserToken,
    fromDate: Date,
    toDate: Date,
    maxEntries: number,
  ): Promise<IManagerImpactSummary> {
    const gatheredData = await this.gatherData(
      organizationToken,
      managerToken,
      fromDate,
      toDate,
    );
    if (!gatheredData) {
      return;
    }

    const impactEntries = await this.reconcileData(gatheredData);
    return this.generateReport(maxEntries, fromDate, toDate, impactEntries);
  }

  async gatherData(
    organizationToken: OrganizationToken,
    managerToken: UserToken,
    fromDate: Date,
    toDate: Date,
  ): Promise<GatheredData> {
    const reports = await this.usersService.getReports(
      managerToken,
      organizationToken,
    );
    if (!reports || reports.length === 0) {
      return;
    }

    const reportTokens = reports.map((report) => report.token);
    const newImpactEntries = await this.impactsService
      .findByUserTokens(reportTokens, fromDate, toDate, 1000)
      .then((entries) => {
        return entries.reduce((map, entry) => {
          map.set(entry.token, entry);
          return map;
        }, new Map<string, IImpact>());
      });

    const newFeedbackCountByImpact = await this.feedbackService.countByEntity(
      organizationToken,
      reportTokens,
      fromDate,
      toDate,
      ManagerVisibleFeedbackVisibility,
    );

    const newCommentCountByImpact = await this.commentsService.countByImpact(
      reportTokens,
      fromDate,
      toDate,
      ManagerVisibleFeedbackVisibility,
    );

    return {
      newImpactEntries,
      newFeedbackCountByImpact,
      newCommentCountByImpact,
    } as any;
  }

  async reconcileData({
    newImpactEntries,
    newFeedbackCountByImpact,
    newCommentCountByImpact,
  }: GatheredData): Promise<IManagerImpactSummaryMetrics[]> {
    const impactEntries: IManagerImpactSummaryMetrics[] = [];
    for (const [token, impactEntry] of newImpactEntries) {
      impactEntries.push({
        impact: impactEntry,
        newImpactEntry: true,
        newFeedbackCount: newFeedbackCountByImpact.get(token) ?? 0,
        newCommentCount: newCommentCountByImpact.get(token) ?? 0,
      });
    }
    const entriesToLoad = [
      ...newFeedbackCountByImpact.keys(),
      ...newCommentCountByImpact.keys(),
    ].filter((token) => !newImpactEntries.has(token));
    const oldImpactEntries =
      entriesToLoad.length > 0
        ? await this.impactsService
            .findAllByTokens(entriesToLoad, true /* withUsers */)
            .then((entries) => {
              return entries.reduce((map, entry) => {
                map.set(entry.token, entry);
                return map;
              }, new Map<ImpactToken, IImpact>());
            })
        : new Map<ImpactToken, IImpact>();
    for (const [token, impactEntry] of oldImpactEntries) {
      impactEntries.push({
        impact: impactEntry,
        newImpactEntry: false,
        newFeedbackCount: newFeedbackCountByImpact.get(token) ?? 0,
        newCommentCount: newCommentCountByImpact.get(token) ?? 0,
      });
    }

    return impactEntries;
  }

  generateReport(
    maxEntries: number,
    fromDate: Date,
    toDate: Date,
    impactEntries: IManagerImpactSummaryMetrics[],
  ) {
    impactEntries.sort(rank);
    const overflowEntries = impactEntries.slice(maxEntries);
    const overflowUsers = uniqBy(
      overflowEntries.map((entry) => entry.impact.user),
      (u) => u.token,
    );

    const overflowMetrics: IManagerImpactSummaryOverflowMetrics = {
      overflowCount: overflowEntries.length,
      overflowUsers,
    };
    return {
      fromDate,
      toDate,
      metrics: impactEntries.slice(0, maxEntries),
      overflowMetrics,
    };
  }
}

function rank(
  a: IManagerImpactSummaryMetrics,
  b: IManagerImpactSummaryMetrics,
): number {
  if (a.newImpactEntry && !b.newImpactEntry) {
    return -1;
  }
  if (!a.newImpactEntry && b.newImpactEntry) {
    return 1;
  }
  const aInteractions = a.newFeedbackCount + a.newCommentCount;
  const bInteractions = a.newCommentCount + b.newCommentCount;
  if (aInteractions == bInteractions) {
    return 0;
  }
  return aInteractions > bInteractions ? -1 : 1;
}
