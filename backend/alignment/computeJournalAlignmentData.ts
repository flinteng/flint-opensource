import {
  DEFAULT_JOURNAL_THRESHOLD_DAYS,
  IJournalAlignmentIndicatorData,
} from '@shared/alignment';
import { IImpact } from '@shared/impacts';
import { addHours, addMonths, addWeeks, isAfter, isEqual, max } from 'date-fns';

const HOURS_IN_MILLISECONDS = 1000 * 60 * 60;

export const computeJournalAlignmentData = (
  lastTwoMonthEntries: IImpact[],
  alignmentEnrolledDate: Date = addMonths(new Date(), -2),
  yellowThresholdDays = DEFAULT_JOURNAL_THRESHOLD_DAYS,
): IJournalAlignmentIndicatorData => {
  const yellowThresholdHours = yellowThresholdDays * 24;
  const now = new Date();

  if (isAfter(alignmentEnrolledDate, addHours(now, -yellowThresholdHours))) {
    return { missingJournalDateRanges: [] };
  }

  const relevantEntries = lastTwoMonthEntries.filter(
    (entry) =>
      isAfter(entry.date, alignmentEnrolledDate) ||
      isEqual(entry.date, alignmentEnrolledDate),
  );

  if (relevantEntries.length === 0) {
    const startDate = max([addWeeks(now, -2), alignmentEnrolledDate]);
    return {
      missingJournalDateRanges: [[startDate, now]],
    };
  }

  const dates = relevantEntries
    .map((entry) => new Date(entry.date))
    .sort(function (a: Date, b: Date) {
      return a.getTime() - b.getTime();
    });
  const allHoursBetween = dates.map((date, index) => {
    const lastDate = index === 0 ? alignmentEnrolledDate : dates[index - 1];
    const hoursBetween =
      Math.abs(date.getTime() - lastDate.getTime()) / HOURS_IN_MILLISECONDS;
    return { hoursBetween, startDate: lastDate, endDate: date };
  });

  allHoursBetween.push({
    hoursBetween:
      Math.abs(now.getTime() - dates[dates.length - 1].getTime()) /
      HOURS_IN_MILLISECONDS,
    startDate: dates[dates.length - 1],
    endDate: now,
  });

  const missingJournalDateRanges = allHoursBetween
    .filter(({ hoursBetween }) => hoursBetween > yellowThresholdHours)
    .map(({ startDate, endDate }): readonly [Date, Date] => {
      return [startDate, endDate];
    })
    .sort((a, b) => a[1].getTime() - b[1].getTime());

  return { missingJournalDateRanges };
};
