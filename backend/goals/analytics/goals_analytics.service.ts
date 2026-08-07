import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ITeamGoalMetrics, IUserGoalMetrics } from '@shared/analytics';
import { exhaustiveCheck } from '@shared/exhaustiveCheck';
import { GoalState } from '@shared/goals';
import { OrganizationToken, UserToken } from '@shared/types';
import { FindOptionsWhere, In, IsNull, Repository } from 'typeorm';

import { Goal } from '../goal.entity';

export interface IGoalsMetricsDatum {
  goalsOnTrack: number;
  goalsAtRisk: number;
  goalsOffTrack: number;
}
export type IGoalsMetricsData = Record<UserToken, IGoalsMetricsDatum>;

@Injectable()
export class GoalsAnalyticsService {
  constructor(
    @InjectRepository(Goal)
    private readonly goals: Repository<Goal>,
  ) {}

  computeTeamGoalMetrics(data: IGoalsMetricsData): ITeamGoalMetrics {
    const metrics: ITeamGoalMetrics = {
      goalsOnTrack: 0,
      goalsAtRisk: 0,
      goalsOffTrack: 0,
    };

    for (const stateCounts of Object.values(data)) {
      const { goalsOnTrack, goalsAtRisk, goalsOffTrack } = stateCounts;
      metrics.goalsOnTrack += goalsOnTrack;
      metrics.goalsAtRisk += goalsAtRisk;
      metrics.goalsOffTrack = goalsOffTrack;
    }

    return metrics;
  }

  computeUserGoalMetrics(
    data: IGoalsMetricsData,
  ): Record<UserToken, IUserGoalMetrics> {
    return data;
  }

  async fetchGoalData(
    userTokens: UserToken[],
    organizationToken: OrganizationToken,
  ): Promise<IGoalsMetricsData> {
    const commonWhere: FindOptionsWhere<Goal> = {
      organizationToken,
      archivedDate: IsNull(),
    };
    const goals = await this.goals.find({
      where: [
        {
          ...commonWhere,
          userToken: In(userTokens),
        },
        {
          ...commonWhere,
          isPublic: true,
          assignedUsers: {
            token: In(userTokens),
          },
        },
      ],
      relations: {
        assignedUsers: true,
      },
    });

    const data: IGoalsMetricsData = {};
    for (const userToken of userTokens) {
      data[userToken] = {
        goalsOnTrack: 0,
        goalsAtRisk: 0,
        goalsOffTrack: 0,
      };
    }

    for (const goal of goals) {
      if (goal.isPublic) {
        for (const assignedUser of goal.assignedUsers) {
          const bucket = data[assignedUser.token];
          if (bucket) {
            processGoal(bucket, goal.state);
          }
        }
      } else {
        processGoal(data[goal.userToken], goal.state);
      }
    }

    return data;
  }
}

// Mutates `datum` to add one goal with the given state.
const processGoal = (datum: IGoalsMetricsDatum, state: GoalState) => {
  switch (state) {
    case GoalState.ON_TRACK:
      datum.goalsOnTrack += 1;
      break;
    case GoalState.AT_RISK:
      datum.goalsAtRisk += 1;
      break;
    case GoalState.OFF_TRACK:
      datum.goalsOffTrack += 1;
      break;
    case GoalState.OPEN:
    case GoalState.COMPLETED:
    case GoalState.OBSOLETE:
      break;
    default:
      exhaustiveCheck(state);
  }
};
