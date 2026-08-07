import {
  AlignmentState,
  DEFAULT_JOURNAL_THRESHOLD_DAYS,
} from '@shared/alignment';
import { IImpact } from '@shared/impacts';
import { addHours, addMonths, isAfter, isEqual } from 'date-fns';

const HOURS_IN_MILLISECONDS = 1000 * 60 * 60;

export const computeJournalAlignmentState = (
  lastTwoMonthEntries: IImpact[],
  alignmentEnrolledDate: Date = addMonths(new Date(), -2),
  yellowThresholdDays = DEFAULT_JOURNAL_THRESHOLD_DAYS,
): AlignmentState => {
  const yellowThresholdHours = yellowThresholdDays * 24;
  const relevantEntries = lastTwoMonthEntries.filter(
    (entry) =>
      isAfter(entry.date, alignmentEnrolledDate) ||
      isEqual(entry.date, alignmentEnrolledDate),
  );
  if (
    isAfter(alignmentEnrolledDate, addHours(new Date(), -yellowThresholdHours))
  ) {
    return AlignmentState.GREEN;
  } else if (relevantEntries.length === 0) {
    return isAfter(
      alignmentEnrolledDate,
      addHours(new Date(), -yellowThresholdHours * 2),
    )
      ? AlignmentState.YELLOW
      : AlignmentState.RED;
  }

  const maxHours = maxHoursBetweenEntries(
    relevantEntries,
    alignmentEnrolledDate,
  );
  if (maxHours <= yellowThresholdHours) {
    return AlignmentState.GREEN;
  } else if (maxHours <= yellowThresholdHours * 2) {
    return AlignmentState.YELLOW;
  }

  return AlignmentState.RED;
};

const maxHoursBetweenEntries = (entries: IImpact[], initialDate: Date) => {
  const dates = entries
    .map((entry) => new Date(entry.date))
    .sort(function (a: Date, b: Date) {
      return a.getTime() - b.getTime();
    });
  const allHoursBetween = dates.map((date, index) => {
    const lastDate = index === 0 ? initialDate : dates[index - 1];
    const hoursBetween =
      Math.abs(date.getTime() - lastDate.getTime()) / HOURS_IN_MILLISECONDS;
    return hoursBetween;
  });
  allHoursBetween.push(
    Math.abs(new Date().getTime() - dates[dates.length - 1].getTime()) /
      HOURS_IN_MILLISECONDS,
  );
  return Math.max(...allHoursBetween);
};
