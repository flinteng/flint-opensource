import { FeedbackService } from '@backend/feedback/feedback.service';
import { ImpactsService } from '@backend/impacts/impacts.service';
import { OneOnOneAnalyticsService } from '@backend/one-on-one/analytics/one-on-one-analytics.service';
import { UsersService } from '@backend/users/users.service';
import { Injectable } from '@nestjs/common';
import { IImpact } from '@shared/impacts';
import { ITeamMetricsResponse, UserImpactMetricsMap } from '@shared/teams';
import { OrganizationToken, UserToken } from '@shared/types';
import { groupBy } from 'lodash';
import { In } from 'typeorm';

@Injectable()
export class TeamSummaryService {
  constructor(
    private readonly impactsService: ImpactsService,
    private readonly usersService: UsersService,
    private readonly feedbackService: FeedbackService,
    private readonly oneOnOneAnalyticsService: OneOnOneAnalyticsService,
  ) {}

  async getTeamSummary(
    managerToken: UserToken,
    organizationToken: OrganizationToken,
  ): Promise<ITeamMetricsResponse> {
    const reports = await this.usersService.getReports(
      managerToken,
      organizationToken,
    );
    const userTokens = reports.map((report) => report.token);
    const userMap = await this.usersService.createUserMap(userTokens);

    const impactEntries = await this.impactsService.find({
      where: { user: { token: In(userTokens) } },
      order: { createdDate: 'DESC' },
      relations: { user: true },
    });

    const userImpactEntries: Record<UserToken, IImpact[]> = groupBy(
      impactEntries,
      'user.token',
    );
    const metrics: UserImpactMetricsMap = {};
    const oneOnOneMetrics =
      await this.oneOnOneAnalyticsService.fetchManagerMetricsData(
        userTokens,
        organizationToken,
      );
    for (const userToken of userTokens) {
      const impactEntries = userImpactEntries[userToken];
      metrics[userToken] = {
        numberOfEntries: impactEntries?.length ?? 0,
        lastEntryDate: impactEntries?.[0]?.createdDate,
        feedbackGiven: 0,
        feedbackReceived: 0,
        completedOneOnOnes: oneOnOneMetrics[userToken].oneOnOnesCompleted,
        managerType: oneOnOneMetrics[userToken].schedule,
      };
    }

    const feedbackCountsByGiver = await this.feedbackService.countByGivers(
      userTokens,
    );
    const feedbackCountsByReceiver = await this.feedbackService.countByReceiver(
      userTokens,
    );

    for (const userToken of userTokens) {
      metrics[userToken].feedbackGiven += feedbackCountsByGiver[userToken] ?? 0;
      metrics[userToken].feedbackReceived +=
        feedbackCountsByReceiver[userToken] ?? 0;
    }

    return { metrics, userMap };
  }
}
