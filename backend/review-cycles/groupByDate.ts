import { ReviewCycleEventType } from '@shared/review-cycles';
import { sortBy } from 'lodash';

export interface IReviewCycleEventDate {
  date: Date;
  types: ReviewCycleEventType[];
}

/**
 * Aggregates `ReviewCycleEventType`s by date,
 * then sorts by date. The order of the
 * `ReviewCycleEventType` array matches the
 * input order.
 */
export const groupByDate = (
  dates: IReviewCycleEventDate[],
): IReviewCycleEventDate[] => {
  const grouped = dates.reduce(
    (
      agg: Map<number, ReviewCycleEventType[]>,
      { date, types },
    ): Map<number, ReviewCycleEventType[]> => {
      if (!agg.has(date.getTime())) {
        agg.set(date.getTime(), []);
      }
      agg.get(date.getTime()).push(...types);
      return agg;
    },
    new Map<number, ReviewCycleEventType[]>(),
  );

  return sortBy([...grouped.entries()], ([timestamp]) => {
    return timestamp;
  }).map(([timestamp, events]): IReviewCycleEventDate => {
    return {
      date: new Date(timestamp),
      types: events,
    };
  });
};
