import {
  AlignmentAnalyticsService,
  IJournalIndicatorMetricsData,
  IOneOnOneIndicatorMetricsData,
} from '@backend/alignment/analytics/alignment_analytics.service';
import {
  GoalsAnalyticsService,
  IGoalsMetricsData,
} from '@backend/goals/analytics/goals_analytics.service';
import {
  IJournalMetricsData,
  ImpactAnalyticsService,
} from '@backend/impacts/analytics/impact_analytics.service';
import {
  IManagerOneOnOneMetricsData,
  IOneOnOneMetricsData,
  OneOnOneAnalyticsService,
} from '@backend/one-on-one/analytics/one-on-one-analytics.service';
import {
  CheckinAnalyticsService,
  ICheckinMetricsData,
} from '@backend/surveys/analytics/checkin_analytics.service';
import { TeamService } from '@backend/team/team.service';
import { Injectable } from '@nestjs/common';
import { ITeamMetrics, TeamMetrics, UserMetrics } from '@shared/analytics';
import { OrganizationToken, TeamToken, UserToken } from '@shared/types';
import { pick, uniq, uniqBy } from 'lodash';

@Injectable()
export class AnalyticsService {
  constructor(
    private readonly teamsService: TeamService,
    private readonly alignmentAnalyticsService: AlignmentAnalyticsService,
    private readonly goalsAnalyticsService: GoalsAnalyticsService,
    private readonly impactAnalyticsService: ImpactAnalyticsService,
    private readonly oneOnOneAnalyticsService: OneOnOneAnalyticsService,
    private readonly checkinAnalyticsService: CheckinAnalyticsService,
  ) {}

  async generateOverviewMetrics(
    organizationToken: OrganizationToken,
    teamToken?: TeamToken,
  ): Promise<ITeamMetrics> {
    const teams = teamToken
      ? await this.teamsService.getSubTeams([teamToken], organizationToken)
      : await this.teamsService.getTeams(organizationToken);
    const allUserTokens = uniq(
      teams.flatMap((team) => team.members.map((member) => member.token)),
    );
    const {
      journalIndicatorMetricsData,
      oneOnOneIndicatorMetricsData,
      goalsMetricsData,
      journalMetricsData,
      oneOnOneData,
      managerOneOnOneData,
      checkinData,
    } = await this.fetchMetricsData(allUserTokens, organizationToken);
    return {
      userCount: allUserTokens.length,
      ...this.alignmentAnalyticsService.computeTeamJournalIndicatorMetrics(
        journalIndicatorMetricsData,
      ),
      ...this.alignmentAnalyticsService.computeTeamOneOnOneIndicatorMetrics(
        oneOnOneIndicatorMetricsData,
      ),
      ...this.goalsAnalyticsService.computeTeamGoalMetrics(goalsMetricsData),
      ...this.oneOnOneAnalyticsService.computeTeamOneOnOneMetrics(oneOnOneData),
      ...this.impactAnalyticsService.computeTeamJournalMetrics(
        journalMetricsData,
      ),
      ...this.oneOnOneAnalyticsService.computeTeamManagerMetrics(
        managerOneOnOneData,
      ),
      ...this.checkinAnalyticsService.computeTeamMetrics(checkinData),
    };
  }

  async generateTeamMetrics(
    organizationToken: OrganizationToken,
    teamToken?: TeamToken,
  ) {
    const teams = teamToken
      ? await this.teamsService.getSubTeams([teamToken], organizationToken)
      : await this.teamsService.getTeams(organizationToken);
    const allUserTokens = uniq(
      teams.flatMap((team) => team.members.map((member) => member.token)),
    );
    const {
      journalIndicatorMetricsData,
      oneOnOneIndicatorMetricsData,
      goalsMetricsData,
      journalMetricsData,
      oneOnOneData,
      managerOneOnOneData,
      checkinData,
    } = await this.fetchMetricsData(allUserTokens, organizationToken);

    const teamMetrics: TeamMetrics = {};
    for (const team of teams) {
      const userTokens = team.members.map((u) => u.token);

      teamMetrics[team.token] = {
        userCount: team.members.length,
        ...this.alignmentAnalyticsService.computeTeamJournalIndicatorMetrics(
          pick(journalIndicatorMetricsData, userTokens),
        ),
        ...this.alignmentAnalyticsService.computeTeamOneOnOneIndicatorMetrics(
          pick(oneOnOneIndicatorMetricsData, userTokens),
        ),
        ...this.goalsAnalyticsService.computeTeamGoalMetrics(
          pick(goalsMetricsData, userTokens),
        ),
        ...this.oneOnOneAnalyticsService.computeTeamOneOnOneMetrics(
          pick(oneOnOneData, userTokens),
        ),
        ...this.impactAnalyticsService.computeTeamJournalMetrics({
          weekIntervals: journalMetricsData.weekIntervals,
          userEntryDates: pick(journalMetricsData.userEntryDates, userTokens),
        }),
        ...this.oneOnOneAnalyticsService.computeTeamManagerMetrics(
          pick(managerOneOnOneData, userTokens),
        ),
        ...this.checkinAnalyticsService.computeTeamMetrics({
          weekIntervals: checkinData.weekIntervals,
          userCheckinDates: pick(checkinData.userCheckinDates, userTokens),
          userParticipantDates: pick(
            checkinData.userParticipantDates,
            userTokens,
          ),
        }),
      };
    }
    return { teamMetrics, teams };
  }

  async generateIndividualMetrics(
    organizationToken: OrganizationToken,
    teamToken?: TeamToken,
  ) {
    const teams = teamToken
      ? await this.teamsService.getSubTeams([teamToken], organizationToken)
      : await this.teamsService.getTeams(organizationToken);
    const users = uniqBy(
      teams.flatMap((team) => team.members),
      'token',
    );
    const userTokens = teams.flatMap((team) =>
      team.members.map((member) => member.token),
    );

    const {
      journalIndicatorMetricsData,
      oneOnOneIndicatorMetricsData,
      goalsMetricsData,
      journalMetricsData,
      oneOnOneData,
      managerOneOnOneData,
      checkinData,
    } = await this.fetchMetricsData(userTokens, organizationToken);

    const userJournalIndicatorMetrics =
      this.alignmentAnalyticsService.computeUserJournalIndicatorMetrics(
        journalIndicatorMetricsData,
      );
    const userOneOnOneIndicatorMetrics =
      this.alignmentAnalyticsService.computeUserOneOnOneIndicatorMetrics(
        oneOnOneIndicatorMetricsData,
      );
    const userGoalMetrics =
      this.goalsAnalyticsService.computeUserGoalMetrics(goalsMetricsData);
    const userOneOnOneMetrics =
      this.oneOnOneAnalyticsService.computeUserOneOnOneMetrics(oneOnOneData);
    const userJournalMetrics =
      this.impactAnalyticsService.computeUserJournalMetrics(journalMetricsData);
    const userManagerOneOnOneMetrics =
      this.oneOnOneAnalyticsService.computeUserManagerMetrics(
        managerOneOnOneData,
      );
    const userCheckinMetrics =
      this.checkinAnalyticsService.computeUserMetrics(checkinData);
    const userMetrics: UserMetrics = {};
    for (const userToken of userTokens) {
      userMetrics[userToken] = {
        ...userGoalMetrics[userToken],
        ...userJournalIndicatorMetrics[userToken],
        ...userOneOnOneIndicatorMetrics[userToken],
        ...userOneOnOneMetrics[userToken],
        ...userJournalMetrics[userToken],
        ...userManagerOneOnOneMetrics[userToken],
        ...userCheckinMetrics[userToken],
      };
    }
    return { userMetrics, users, teams };
  }

  private async fetchMetricsData(
    userTokens: UserToken[],
    organizationToken: OrganizationToken,
  ): Promise<{
    journalIndicatorMetricsData: IJournalIndicatorMetricsData;
    oneOnOneIndicatorMetricsData: IOneOnOneIndicatorMetricsData;
    goalsMetricsData: IGoalsMetricsData;
    journalMetricsData: IJournalMetricsData;
    oneOnOneData: IOneOnOneMetricsData;
    managerOneOnOneData: IManagerOneOnOneMetricsData;
    checkinData: ICheckinMetricsData;
  }> {
    const journalIndicatorMetricsData =
      await this.alignmentAnalyticsService.fetchJournalIndicatorData(
        userTokens,
        organizationToken,
      );
    const oneOnOneIndicatorMetricsData =
      await this.alignmentAnalyticsService.fetchOneOnOneIndicatorData(
        userTokens,
        organizationToken,
      );

    const goalsMetricsData = await this.goalsAnalyticsService.fetchGoalData(
      userTokens,
      organizationToken,
    );
    const journalMetricsData =
      await this.impactAnalyticsService.fetchJournalData(
        userTokens,
        organizationToken,
      );
    const oneOnOneData = await this.oneOnOneAnalyticsService.fetchOneOnOneData(
      userTokens,
      organizationToken,
    );
    const managerOneOnOneData =
      await this.oneOnOneAnalyticsService.fetchManagerMetricsData(
        userTokens,
        organizationToken,
      );
    const checkinData = await this.checkinAnalyticsService.fetchMetrics(
      userTokens,
      organizationToken,
    );

    return {
      journalIndicatorMetricsData,
      oneOnOneIndicatorMetricsData,
      goalsMetricsData,
      journalMetricsData,
      oneOnOneData,
      managerOneOnOneData,
      checkinData,
    };
  }
}
