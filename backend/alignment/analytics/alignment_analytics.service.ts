import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AlignmentState, AlignmentType } from '@shared/alignment';
import {
  ITeamJournalAlignmentMetrics,
  ITeamOneOnOneAlignmentMetrics,
  IUserJournalAlignmentMetrics,
  IUserOneOnOneAlignmentMetrics,
} from '@shared/analytics';
import { exhaustiveCheck } from '@shared/exhaustiveCheck';
import { OrganizationToken, UserToken } from '@shared/types';
import { In, Repository } from 'typeorm';

import { AlignmentEnrollmentService } from '../alignment_enrollment.service';
import { AlignmentIndicator } from '../alignment_indicator.entity';
import { AlignmentSettingsService } from '../settings/alignment.settings.service';

export type IOneOnOneIndicatorMetricsData = Record<
  UserToken,
  {
    oneOnOnesAlignment: AlignmentState;
  }
>;

export type IJournalIndicatorMetricsData = Record<
  UserToken,
  { journalAlignment: AlignmentState }
>;

@Injectable()
export class AlignmentAnalyticsService {
  constructor(
    @InjectRepository(AlignmentIndicator)
    private readonly indicators: Repository<AlignmentIndicator>,
    private readonly alignmentEnrollment: AlignmentEnrollmentService,
    private readonly alignmentSettingsService: AlignmentSettingsService,
  ) {}

  async fetchOneOnOneIndicatorData(
    userTokens: UserToken[],
    organizationToken: OrganizationToken,
  ): Promise<IOneOnOneIndicatorMetricsData> {
    const indicators = await this.findIndicators(
      userTokens,
      organizationToken,
      AlignmentType.ACTIVE_ONE_ON_ONES,
    );
    const data: IOneOnOneIndicatorMetricsData = {};
    for (const { userToken, state } of indicators) {
      data[userToken] = { oneOnOnesAlignment: state };
    }
    return data;
  }

  computeTeamOneOnOneIndicatorMetrics(
    data: IOneOnOneIndicatorMetricsData,
  ): ITeamOneOnOneAlignmentMetrics {
    const metrics: ITeamOneOnOneAlignmentMetrics = {
      oneOnOnesAlignmentOnTrack: 0,
      oneOnOnesAlignmentAtRisk: 0,
      oneOnOnesAlignmentOffTrack: 0,
    };
    for (const { oneOnOnesAlignment } of Object.values(data)) {
      switch (oneOnOnesAlignment) {
        case AlignmentState.RED:
          metrics.oneOnOnesAlignmentOffTrack += 1;
          break;
        case AlignmentState.YELLOW:
          metrics.oneOnOnesAlignmentAtRisk += 1;
          break;
        case AlignmentState.GREEN:
          metrics.oneOnOnesAlignmentOnTrack += 1;
          break;
        default:
          exhaustiveCheck(oneOnOnesAlignment);
      }
    }

    return metrics;
  }

  computeUserOneOnOneIndicatorMetrics(
    data: IOneOnOneIndicatorMetricsData,
  ): Record<UserToken, IUserOneOnOneAlignmentMetrics> {
    return data;
  }

  private async findIndicators(
    userTokens: UserToken[],
    organizationToken: OrganizationToken,
    alignmentType: AlignmentType,
  ) {
    const indicatorEnabled = await this.alignmentSettingsService.isEnabled(
      alignmentType,
      organizationToken,
    );
    if (!indicatorEnabled) {
      return [];
    }

    const usersEnrolled = await this.alignmentEnrollment.areUsersEnrolled(
      organizationToken,
      userTokens,
    );
    const enrolledUserTokens = userTokens.filter(
      (token) => usersEnrolled[token],
    );
    return await this.indicators.find({
      where: {
        organizationToken,
        userToken: In(enrolledUserTokens),
        type: alignmentType,
      },
    });
  }

  async fetchJournalIndicatorData(
    userTokens: UserToken[],
    organizationToken: OrganizationToken,
  ): Promise<IJournalIndicatorMetricsData> {
    const indicators = await this.findIndicators(
      userTokens,
      organizationToken,
      AlignmentType.ACTIVE_JOURNAL,
    );
    const data: IJournalIndicatorMetricsData = {};
    for (const { userToken, state } of indicators) {
      data[userToken] = { journalAlignment: state };
    }
    return data;
  }

  computeUserJournalIndicatorMetrics(
    data: IJournalIndicatorMetricsData,
  ): Record<UserToken, IUserJournalAlignmentMetrics> {
    return data;
  }

  computeTeamJournalIndicatorMetrics(
    data: IJournalIndicatorMetricsData,
  ): ITeamJournalAlignmentMetrics {
    const metrics: ITeamJournalAlignmentMetrics = {
      journalAlignmentOnTrack: 0,
      journalAlignmentAtRisk: 0,
      journalAlignmentOffTrack: 0,
    };
    for (const { journalAlignment } of Object.values(data)) {
      switch (journalAlignment) {
        case AlignmentState.RED:
          metrics.journalAlignmentOffTrack += 1;
          break;
        case AlignmentState.YELLOW:
          metrics.journalAlignmentAtRisk += 1;
          break;
        case AlignmentState.GREEN:
          metrics.journalAlignmentOnTrack += 1;
          break;
        default:
          exhaustiveCheck(journalAlignment);
      }
    }

    return metrics;
  }
}
