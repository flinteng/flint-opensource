import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DateBucket,
  ITeamJournalMetrics,
  IUserJournalMetrics,
} from '@shared/analytics';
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

import { Impact } from '../impact.entity';
import { bucketEntries, bucketsToLabeledMetrics } from './bucketEntries';

export interface IJournalMetricsData {
  // The start date of each interval. weekIntervals[0] >= min(entryDates)
  weekIntervals: Date[];
  userEntryDates: Record<UserToken, Date[]>;
}

@Injectable()
export class ImpactAnalyticsService {
  constructor(
    @InjectRepository(Impact)
    private readonly entries: Repository<Impact>,
  ) {}

  async fetchJournalData(
    userTokens: UserToken[],
    organizationToken: OrganizationToken,
  ): Promise<IJournalMetricsData> {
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

    const results = await this.entries
      .createQueryBuilder()
      .select('"userToken"')
      .addSelect('"date"')
      .where({
        date: MoreThanOrEqual(lookback),
        userToken: In(userTokens),
        organizationToken,
      })
      .orderBy({
        date: 'ASC',
      })
      .getRawMany<{ userToken: UserToken; date: string }>();

    const data: IJournalMetricsData = {
      weekIntervals,
      userEntryDates: {},
    };

    for (const userToken of userTokens) {
      data.userEntryDates[userToken] = [];
    }

    for (const result of results) {
      data.userEntryDates[result.userToken].push(new Date(result.date));
    }

    return data;
  }

  computeTeamJournalMetrics({
    weekIntervals,
    userEntryDates,
  }: IJournalMetricsData): ITeamJournalMetrics {
    const metrics: ITeamJournalMetrics = {
      journalWeeklyUsage: [],
      journalUsersWithEntries: 0,
    };
    const buckets: DateBucket[] = weekIntervals.map((startDate) => ({
      startDate,
      entryCount: 0,
    }));
    for (const userToken of Object.keys(userEntryDates) as UserToken[]) {
      const entryDates = userEntryDates[userToken];
      if (isJournalActive(entryDates)) {
        metrics.journalUsersWithEntries += 1;
      }
      bucketEntries(buckets, entryDates);
    }

    metrics.journalWeeklyUsage = bucketsToLabeledMetrics(buckets);
    return metrics;
  }

  computeUserJournalMetrics(
    data: IJournalMetricsData,
  ): Record<UserToken, IUserJournalMetrics> {
    const metrics: Record<UserToken, IUserJournalMetrics> = {};

    const { weekIntervals, userEntryDates } = data;
    for (const userToken of Object.keys(userEntryDates) as UserToken[]) {
      const entryDates = userEntryDates[userToken];
      const buckets = weekIntervals.map((startDate) => ({
        startDate,
        entryCount: 0,
      }));

      bucketEntries(buckets, entryDates);

      metrics[userToken] = {
        journalWeeklyUsage: bucketsToLabeledMetrics(buckets),
        journalActivity: isJournalActive(entryDates),
      };
    }
    return metrics;
  }
}

/**
 * The amount of days we check in the past to consider whether someone is a 'active'.
 * powers `ITeamJournalMetrics.journalUsersWithEntries` and `IUserJournalMetrics.journalActivity`
 *
 * `JOURNAL_ACTIVE_LOOKBACK_DAYS` must be less than ~4 weeks since we only pull journals from the last 5 weeks (approximately).
 */
const JOURNAL_ACTIVE_LOOKBACK_DAYS = 14;

/**
 *
 * @param journalDates ascending order sorted list of dates of journal entries.
 * @returns whether the user's journal is active.
 */
const isJournalActive = (journalDates: Date[]): boolean => {
  if (journalDates.length === 0) {
    return false;
  }
  return (
    journalDates[journalDates.length - 1].getTime() >=
    addDays(new Date(), -JOURNAL_ACTIVE_LOOKBACK_DAYS).getTime()
  );
};
