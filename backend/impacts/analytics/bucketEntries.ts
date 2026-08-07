import { DateBucket, ILabeledMetric } from '@shared/analytics';
import { formatDate } from '@shared/formatDate';
import { isMonday, previousMonday, startOfDay } from 'date-fns';

/**
 * Updates the `entryCount` of each `DateBucket` based on the provided `entryDates`.
 * This method mutates the `entryCount` of each `DateBucket`.
 *
 * @param dateBuckets Sorted by ascending order of `startDate`
 * @param entryDates Sorted in ascending order
 */

export const bucketEntries = (
  dateBuckets: DateBucket[],
  entryDates: Date[],
) => {
  const startDateCounts: Record<string, number> = {};
  for (const date of entryDates) {
    const startDateKey = dateBucketKey(date);
    if (startDateCounts[startDateKey] === undefined) {
      startDateCounts[startDateKey] = 0;
    }

    startDateCounts[startDateKey]++;
  }

  for (const dateBucket of dateBuckets) {
    const startDateKey = dateBucketKey(dateBucket.startDate);
    dateBucket.entryCount += startDateCounts[startDateKey] ?? 0;
  }
};
const dateBucketKey = (date: Date) => {
  return startOfDay(isMonday(date) ? date : previousMonday(date)).toISOString();
};
export const bucketsToLabeledMetrics = (
  buckets: DateBucket[],
): ILabeledMetric[] => {
  return buckets.map(({ startDate, entryCount }) => ({
    label: formatDate(startDate),
    value: entryCount,
  }));
};
