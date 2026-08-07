import { DayOfWeek, ScheduleType } from '@shared/one-on-one';
import { IAutoScheduledEventUpdate } from '@shared/scheduled_event';
import { SupportedTimezone, getTimezoneDate } from '@shared/timezones';
import {
  addDays,
  addWeeks,
  differenceInHours,
  getDay,
  isAfter,
} from 'date-fns';

/**
 * Returns a date string in the format a `ScheduledEvent` uses.
 * The returned date will always be greater than or equal to
 * `startDate` and 'aligned' with the schedule.
 *
 * 'Aligned' means there's a whole number interval of time
 * between `startDate` and the returned date where the
 * interval is defined as:
 *  - WEEKLY: whole number weeks
 *  - BIWEEKLY: whole number fortnights
 */
export function nextOneOnOneDate(
  tzCode: SupportedTimezone,
  now: Date,
  startDate: Date,
  schedule:
    | ScheduleType.WEEKLY
    | ScheduleType.BIWEEKLY
    | ScheduleType.MULTIPLE_PER_WEEK,
  daysOfWeek?: DayOfWeek[],
): {
  reminderEventUpdate: IAutoScheduledEventUpdate;
  endEventUpdate: IAutoScheduledEventUpdate;
  date: string;
} {
  const nowCopy = new Date(now.valueOf());
  // `nowCopy` matches the hour/min/sec/ms components of `startDate`
  // so we can count the days away from `now`.
  nowCopy.setHours(
    startDate.getHours(),
    startDate.getMinutes(),
    startDate.getSeconds(),
    startDate.getMilliseconds(),
  );
  if (schedule === ScheduleType.MULTIPLE_PER_WEEK) {
    if (
      !daysOfWeek ||
      daysOfWeek.length === 0 ||
      !daysOfWeek.every((day) => day >= 0 && day <= 6)
    ) {
      throw new Error(
        'Invalid daysOfWeek for for MULTIPLE_PER_WEEK 1-on-1 schedule',
      );
    }

    // increment next date by one day until it matches something in daysOfWeek
    let next = isAfter(startDate, nowCopy) ? startDate : nowCopy;
    while (true) {
      if (daysOfWeek.includes(getDay(next))) {
        break;
      }

      next = addDays(next, 1);
    }

    return {
      reminderEventUpdate: createReminderEventUpdate(next, tzCode),
      endEventUpdate: createEndEventUpdate(next, tzCode),
      date: getTimezoneDate(tzCode, next),
    };
  }

  if (isAfter(startDate, nowCopy)) {
    return {
      reminderEventUpdate: createReminderEventUpdate(startDate, tzCode),
      endEventUpdate: createEndEventUpdate(startDate, tzCode),
      date: getTimezoneDate(tzCode, startDate),
    };
  }

  const dayDiff = Math.ceil(differenceInHours(nowCopy, startDate) / 24) | 0;
  if (schedule === ScheduleType.WEEKLY) {
    // Whether the current day is already week aligned, and if it is
    // we add one extra week to the next date because
    // we don't want the 'current' date to ever be our next scheduled date.
    const isTodayAligned = dayDiff % 7 === 0;

    // Difference in weeks ignoring DST: https://date-fns.org/v3.6.0/docs/differenceInWeeks#
    const diff =
      Math.ceil(differenceInHours(nowCopy, startDate) / (7 * 24)) | 0;
    const next = addWeeks(startDate, isTodayAligned ? diff + 1 : diff);

    /*
     * We want `next` to always be 'week aligned' with `startDate` and to be greater than `startDate`.
     * Two cases:
     *  1. `diff` was an exact match to get to the current week and therefore must be 'week aligned'
     *  2. `diff` was a fractional week that was rounded up => `now` + `diff` weeks > `now` but is still 'week aligned' with `startDate`
     */
    return {
      reminderEventUpdate: createReminderEventUpdate(next, tzCode),
      endEventUpdate: createEndEventUpdate(next, tzCode),
      date: getTimezoneDate(tzCode, next),
    };
  }
  if (schedule === ScheduleType.BIWEEKLY) {
    // Whether the current day is already fortnightly aligned, for the same
    // reasons as the weekly case.
    const isTodayAligned = dayDiff % 14 === 0;
    // Difference in weeks ignoring DST: https://date-fns.org/v3.6.0/docs/differenceInWeeks#
    const diff =
      Math.ceil(differenceInHours(nowCopy, startDate) / (7 * 24)) | 0;

    /*
     * Two cases:
     *  1. `diff` is odd: we add 1 week to round up and stay 'biweekly aligned' from `startDate`
     *  2. `diff` is even: we're 'biweekly aligned' already
     */
    const next = addWeeks(
      addWeeks(startDate, diff % 2 === 0 ? diff : diff + 1),
      isTodayAligned ? 2 : 0,
    );

    return {
      reminderEventUpdate: createReminderEventUpdate(next, tzCode),
      endEventUpdate: createEndEventUpdate(next, tzCode),
      date: getTimezoneDate(tzCode, next),
    };
  }

  throw new Error(`Unknown schedule value: ${schedule as any}`);
}

const createReminderEventUpdate = (
  d: Date,
  timezone: SupportedTimezone,
): IAutoScheduledEventUpdate => ({
  manual: false,
  date: getTimezoneDate(timezone, d),
  hour: 8,
  timezone,
});

const createEndEventUpdate = (
  d: Date,
  timezone: SupportedTimezone,
): IAutoScheduledEventUpdate => ({
  manual: false,
  date: getTimezoneDate(timezone, d),
  hour: 23,
  timezone,
});
