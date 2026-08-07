import {
  bucketEntries,
  bucketsToLabeledMetrics,
} from '@backend/impacts/analytics/bucketEntries';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DateBucket,
  ITeamCheckinsMetrics,
  IUserCheckinsMetrics,
} from '@shared/analytics';
import { SurveyType } from '@shared/surveys';
import { OrganizationToken, UserToken } from '@shared/types';
import {
  addDays,
  addWeeks,
  eachWeekOfInterval,
  endOfDay,
  lastDayOfWeek,
  startOfDay,
} from 'date-fns';
import { In, MoreThanOrEqual, Repository } from 'typeorm';

import { SurveyParticipant } from '../survey-participant.entity';

export interface ICheckinMetricsData {
  // The start date of each interval. weekIntervals[0] >= min(entryDates)
  weekIntervals: Date[];
  userParticipantDates: Record<UserToken, Date[]>;
  userCheckinDates: Record<UserToken, Date[]>;
}

@Injectable()
export class CheckinAnalyticsService {
  constructor(
    @InjectRepository(SurveyParticipant)
    private readonly participants: Repository<SurveyParticipant>,
  ) {}

  computeTeamMetrics({
    userCheckinDates,
    userParticipantDates,
    weekIntervals,
  }: ICheckinMetricsData): ITeamCheckinsMetrics {
    const metrics: ITeamCheckinsMetrics = {
      checkinWeeklyUsage: [],
      usersWithCheckins: 0,
      usersAsParticipants: 0,
    };

    const buckets: DateBucket[] = weekIntervals.map((startDate) => ({
      startDate,
      entryCount: 0,
    }));
    for (const userToken of Object.keys(userParticipantDates) as UserToken[]) {
      const checkinDates = userCheckinDates[userToken];
      metrics.usersAsParticipants += 1;
      if (isRecentCheckinParticipant(checkinDates)) {
        metrics.usersWithCheckins += 1;
      }
      bucketEntries(buckets, checkinDates);
    }

    metrics.checkinWeeklyUsage = bucketsToLabeledMetrics(buckets);
    return metrics;
  }

  async fetchMetrics(
    userTokens: UserToken[],
    organizationToken: OrganizationToken,
  ): Promise<ICheckinMetricsData> {
    // We use `endOfDay` to make sure `lastDayOfWeek` doesn't take us backwards in time if today is the last day of the week.
    const endOfCurrentWeek = endOfDay(lastDayOfWeek(new Date()));
    const lookback = startOfDay(addWeeks(endOfCurrentWeek, -5));
    const weekIntervals = eachWeekOfInterval(
      {
        start: lookback,
        end: endOfCurrentWeek,
      },
      { weekStartsOn: 1 }, // First day = monday.
    );

    const participants = await this.participants.find({
      where: {
        createdDate: MoreThanOrEqual(lookback),
        userToken: In(userTokens),
        organizationToken,
        cycle: {
          type: SurveyType.CHECK_IN,
        },
      },
      relations: {
        cycle: true,
      },
      order: {
        submittedDate: 'ASC',
      },
    });

    const data: ICheckinMetricsData = {
      weekIntervals,
      userParticipantDates: {},
      userCheckinDates: {},
    };

    for (const participant of participants) {
      if (!data.userParticipantDates[participant.userToken]) {
        data.userParticipantDates[participant.userToken] = [];
      }
      if (!data.userCheckinDates[participant.userToken]) {
        data.userCheckinDates[participant.userToken] = [];
      }

      data.userParticipantDates[participant.userToken].push(
        new Date(participant.createdDate),
      );
      if (participant.submittedDate) {
        data.userCheckinDates[participant.userToken].push(
          new Date(participant.submittedDate),
        );
      }
    }

    return data;
  }

  computeUserMetrics(
    data: ICheckinMetricsData,
  ): Record<UserToken, IUserCheckinsMetrics> {
    const metrics: Record<UserToken, IUserCheckinsMetrics> = {};

    const { weekIntervals, userCheckinDates, userParticipantDates } = data;
    for (const userToken of Object.keys(userParticipantDates) as UserToken[]) {
      const checkinDates = userCheckinDates[userToken];
      const buckets = weekIntervals.map((startDate) => ({
        startDate,
        entryCount: 0,
      }));

      bucketEntries(buckets, checkinDates);

      metrics[userToken] = {
        checkinWeeklyUsage: bucketsToLabeledMetrics(buckets),
        checkinActivity: isRecentCheckinParticipant(checkinDates),
        checkinParticipant: true,
      };
    }
    return metrics;
  }
}

const CHECKIN_RECENT_LOOKBACK_DAYS = 14;
/**
 * @param checkinDates ascending order sorted list of dates of journal entries.
 * @returns whether the user's journal is active.
 */
const isRecentCheckinParticipant = (checkinDates: Date[]): boolean => {
  if (checkinDates.length === 0) {
    return false;
  }
  return (
    checkinDates[checkinDates.length - 1].getTime() >=
    addDays(new Date(), -CHECKIN_RECENT_LOOKBACK_DAYS).getTime()
  );
};
