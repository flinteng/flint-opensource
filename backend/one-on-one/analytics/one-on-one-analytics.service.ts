import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  ITeamManagerOneOnOneMetrics,
  ITeamOneOnOneMetrics,
  IUserManagerOneOnOneMetrics,
  IUserOneOnOneMetrics,
} from '@shared/analytics';
import { OneOnOneRelationshipToken, ScheduleType } from '@shared/one-on-one';
import { OrganizationToken, UserToken } from '@shared/types';
import { addDays } from 'date-fns';
import { In, IsNull, MoreThanOrEqual, Not, Repository } from 'typeorm';

import { OneOnOneRelationship } from '../one-on-one-relationship.entity';
import { OneOnOne } from '../one-on-one.entity';

export type IOneOnOneMetricsData = Record<
  UserToken,
  {
    oneOnOnesScheduled: Set<OneOnOneRelationshipToken>;
    // complete one on ones in the last `ONE_ON_ONE_LOOKBACK_DAYS` days.
    oneOnOnesCompleted: number;
  }
>;

export type IManagerOneOnOneMetricsData = Record<
  UserToken,
  {
    oneOnOnesCompleted: number;
    // The ScheduleType of the 1:1 or undefined if it wasn't explicitly scheduled.
    schedule: ScheduleType | undefined;
  }
>;

const ONE_ON_ONE_LOOKBACK_DAYS = 14;

@Injectable()
export class OneOnOneAnalyticsService {
  constructor(
    @InjectRepository(OneOnOne)
    private readonly oneOnOnes: Repository<OneOnOne>,
    @InjectRepository(OneOnOneRelationship)
    private readonly relationships: Repository<OneOnOneRelationship>,
  ) {}

  computeTeamOneOnOneMetrics(data: IOneOnOneMetricsData): ITeamOneOnOneMetrics {
    const metrics: ITeamOneOnOneMetrics = {
      oneOnOnesScheduled: 0,
      oneOnOnesUsersWithCompleted: 0,
    };

    for (const { oneOnOnesScheduled, oneOnOnesCompleted } of Object.values(
      data,
    )) {
      metrics.oneOnOnesScheduled += oneOnOnesScheduled.size;
      if (oneOnOnesCompleted > 0) {
        metrics.oneOnOnesUsersWithCompleted += 1;
      }
    }

    return metrics;
  }

  computeUserOneOnOneMetrics(
    data: IOneOnOneMetricsData,
  ): Record<UserToken, IUserOneOnOneMetrics> {
    const results: Record<UserToken, IUserOneOnOneMetrics> = {};
    for (const userToken of Object.keys(data) as UserToken[]) {
      const { oneOnOnesScheduled, oneOnOnesCompleted: completeOneOnOnes } =
        data[userToken];
      results[userToken] = {
        oneOneOnesScheduled: oneOnOnesScheduled.size,
        oneOneOnesCompleted: completeOneOnOnes,
      };
    }
    return results;
  }

  async fetchOneOnOneData(
    userTokens: UserToken[],
    organizationToken: OrganizationToken,
  ) {
    const relationships = await this.relationships.find({
      where: [
        {
          ownerUserToken: In(userTokens),
          organizationToken,
        },
        {
          counterpartUserToken: In(userTokens),
          organizationToken,
        },
      ],
    });

    const relationshipTokens = relationships.map((r) => r.token);
    const activeRelationshipOneOnOnes = await this.oneOnOnes
      .createQueryBuilder()
      .select('"relationshipToken"')
      .addSelect('COUNT("token")', 'count')
      .where({
        relationshipToken: In(relationshipTokens),
        endedDate: MoreThanOrEqual(
          addDays(new Date(), -ONE_ON_ONE_LOOKBACK_DAYS),
        ),
        organizationToken,
      })
      .groupBy('"relationshipToken"')
      .getRawMany<{
        relationshipToken: OneOnOneRelationshipToken;
        count: string;
      }>();

    const data: IOneOnOneMetricsData = {};
    for (const userToken of userTokens) {
      data[userToken] = {
        oneOnOnesScheduled: new Set(),
        oneOnOnesCompleted: 0,
      };
    }
    const completeOneOnOnes = new Map<OneOnOneRelationshipToken, number>();
    for (const { relationshipToken, count } of activeRelationshipOneOnOnes) {
      completeOneOnOnes.set(relationshipToken, parseInt(count));
    }

    for (const relationship of relationships) {
      const ownerData = data[relationship.ownerUserToken];
      const counterpartData = data[relationship.counterpartUserToken];
      if (relationship.scheduleUpdatedDate) {
        if (ownerData) {
          ownerData.oneOnOnesScheduled.add(relationship.token);
        }
        if (counterpartData) {
          counterpartData.oneOnOnesScheduled.add(relationship.token);
        }
      }
      const completeCount = completeOneOnOnes.get(relationship.token);
      if (completeCount) {
        if (ownerData) {
          ownerData.oneOnOnesCompleted += completeCount;
        }
        if (counterpartData) {
          counterpartData.oneOnOnesCompleted += completeCount;
        }
      }
    }

    return data;
  }

  computeTeamManagerMetrics(
    data: IManagerOneOnOneMetricsData,
  ): ITeamManagerOneOnOneMetrics {
    const metrics: ITeamManagerOneOnOneMetrics = {
      managerOneOnOnesScheduled: 0,
    };

    for (const { schedule } of Object.values(data)) {
      if (schedule) {
        metrics.managerOneOnOnesScheduled += 1;
      }
    }
    return metrics;
  }

  computeUserManagerMetrics(
    data: IManagerOneOnOneMetricsData,
  ): Record<UserToken, IUserManagerOneOnOneMetrics> {
    const metrics: Record<UserToken, IUserManagerOneOnOneMetrics> = {};

    for (const userToken of Object.keys(data) as UserToken[]) {
      const userData = data[userToken];
      metrics[userToken] = {
        managerOneOnOnesCompleted: userData.oneOnOnesCompleted,
        schedule: userData.schedule,
      };
    }

    return metrics;
  }

  async fetchManagerMetricsData(
    userTokens: UserToken[],
    organizationToken: OrganizationToken,
  ): Promise<IManagerOneOnOneMetricsData> {
    const ownerSide = await this.relationships
      .createQueryBuilder('relationship')
      .leftJoin('relationship.ownerUser', 'owner')
      .andWhere('"owner"."managerTokens" IS NOT NULL')
      .andWhere('array_length("owner"."managerTokens", 1) > 0')
      .andWhere(
        '"relationship"."counterpartUserToken" = "owner"."managerTokens"[1]',
      )
      .andWhere({ ownerUserToken: In(userTokens) })
      .getMany();

    const counterpartSide = await this.relationships
      .createQueryBuilder('relationship')
      .leftJoin('relationship.counterpartUser', 'counterpart')
      .andWhere('"counterpart"."managerTokens" IS NOT NULL')
      .andWhere('array_length("counterpart"."managerTokens", 1) > 0')
      .andWhere(
        '"relationship"."ownerUserToken" = "counterpart"."managerTokens"[1]',
      )
      .andWhere({ counterpartUserToken: In(userTokens) })
      .getMany();

    // UserToken to OneOnOneRelationship with their manager.
    const relationshipByUser = new Map<UserToken, OneOnOneRelationship>();
    for (const relationship of ownerSide) {
      relationshipByUser.set(relationship.ownerUserToken, relationship);
    }
    for (const relationship of counterpartSide) {
      relationshipByUser.set(relationship.counterpartUserToken, relationship);
    }

    const rawCompletedCounts = await this.oneOnOnes
      .createQueryBuilder('oneonone')
      .select('oneonone.relationshipToken', 'relationshipToken')
      .addSelect('COUNT(*)', 'count')
      .where({
        endedDate: Not(IsNull()),
        organizationToken,
        relationshipToken: In(
          [...relationshipByUser.values()].map((r) => r.token),
        ),
      })
      .groupBy('oneonone.relationshipToken')
      .getRawMany<{
        relationshipToken: OneOnOneRelationshipToken;
        count: string;
      }>();
    const completedCounts = new Map<OneOnOneRelationshipToken, number>();
    for (const { relationshipToken, count } of rawCompletedCounts) {
      completedCounts.set(relationshipToken, parseInt(count));
    }

    const metrics: IManagerOneOnOneMetricsData = {};
    for (const userToken of userTokens) {
      const relationship = relationshipByUser.get(userToken);
      if (!relationship) {
        metrics[userToken] = { oneOnOnesCompleted: 0, schedule: undefined };
        continue;
      }
      metrics[userToken] = {
        schedule: relationship.scheduleUpdatedDate
          ? relationship.schedule
          : undefined,
        oneOnOnesCompleted: completedCounts.get(relationship.token) ?? 0,
      };
    }

    return metrics;
  }
}
