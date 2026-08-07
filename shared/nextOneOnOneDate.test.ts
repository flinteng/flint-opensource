import { ScheduleType } from '@shared/one-on-one';
import { SupportedTimezone } from '@shared/timezones';
import { addDays, addWeeks } from 'date-fns';

import { nextOneOnOneDate } from './nextOneOnOneDate';

// Wednesday, 6 March 2024 @ 1:00 PM UTC
const now = new Date(Date.UTC(2024, 2, 6, 14, 0, 0, 0));
const tzCode = SupportedTimezone['America/New_York'];

describe('nextOneOnOneDate', () => {
  describe('ScheduleType.WEEKLY', () => {
    it('Returns the `startDate` when it is after `now`', async () => {
      const startDate = new Date(Date.UTC(2024, 2, 13, 23, 59, 59, 999));
      const next = nextOneOnOneDate(
        tzCode,
        now,
        startDate,
        ScheduleType.WEEKLY,
      );
      expect(next.reminderEventUpdate.date).toEqual('2024-03-13');
    });
    it('Returns the next week when `startDate` is equal to `now`', async () => {
      const startDate = new Date(Date.UTC(2024, 2, 6, 23, 59, 59, 999));
      const next = nextOneOnOneDate(
        tzCode,
        now,
        startDate,
        ScheduleType.WEEKLY,
      );
      expect(next.reminderEventUpdate.date).toEqual('2024-03-13');
    });
    it('Returns `now`+1 week when `now` is in the future and week aligned with `startDate`', async () => {
      const startDate = addWeeks(toStartDate(now), -1);
      const next = nextOneOnOneDate(
        tzCode,
        now,
        startDate,
        ScheduleType.WEEKLY,
      );
      expect(next.reminderEventUpdate.date).toEqual('2024-03-13');
    });
    it('Returns the next week aligned date after `now` when `now` is after `startDate` and `now` is not week aligned with `startDate`', async () => {
      // 5 March 2024.
      const startDate = new Date(Date.UTC(2024, 2, 5, 23, 59, 59, 999));
      const next = nextOneOnOneDate(
        tzCode,
        now,
        startDate,
        ScheduleType.WEEKLY,
      );
      expect(next.reminderEventUpdate.date).toEqual('2024-03-12');
    });
  });
  describe('ScheduleType.BIWEEKLY', () => {
    it('Returns the `startDate` when it is after `now`', async () => {
      // 13 Mar 2024.
      const startDate = new Date(Date.UTC(2024, 2, 13, 23, 59, 59, 999));
      const next = nextOneOnOneDate(
        tzCode,
        now,
        startDate,
        ScheduleType.BIWEEKLY,
      );
      expect(next.reminderEventUpdate.date).toEqual('2024-03-13');
    });
    it('Returns the next fortnight when `startDate` is equal to `now`', async () => {
      // 6 Mar 2024.
      const startDate = new Date(Date.UTC(2024, 2, 6, 23, 59, 59, 999));
      const next = nextOneOnOneDate(
        tzCode,
        now,
        startDate,
        ScheduleType.BIWEEKLY,
      );
      expect(next.reminderEventUpdate.date).toEqual('2024-03-20');
    });
    it('Returns `now`+2 weeks when the `now` is in the future and biweekly aligned with `startDate`', async () => {
      // 21 Feb 2024.
      const startDate = new Date(Date.UTC(2024, 1, 21, 23, 59, 59, 999));

      const next = nextOneOnOneDate(
        tzCode,
        now,
        startDate,
        ScheduleType.BIWEEKLY,
      );
      expect(next.reminderEventUpdate.date).toEqual('2024-03-20');
    });
    it.each([
      {
        // 28 Feb 2024.
        startDate: new Date(Date.UTC(2024, 1, 28, 23, 59, 59, 999)),
        expected: '2024-03-13',
      },
      {
        // 5 Mar 2024.
        startDate: new Date(Date.UTC(2024, 2, 5, 23, 59, 59, 999)),
        expected: '2024-03-19',
      },
      {
        // 27 Feb 2024.
        startDate: new Date(Date.UTC(2024, 1, 27, 23, 59, 59, 999)),
        expected: '2024-03-12',
      },
    ])(
      'Returns the next biweekly aligned date after `now` when `now` is after `startDate` and `now` is not biweekly aligned with `startDate`',
      async ({ startDate, expected }) => {
        const next = nextOneOnOneDate(
          tzCode,
          now,
          startDate,
          ScheduleType.BIWEEKLY,
        );
        // 2 weeks after 28 Feb 2024.
        expect(next.reminderEventUpdate.date).toEqual(expected);
      },
    );
  });
  describe('ScheduleType.MULTIPLE_PER_WEEK', () => {
    test('Missing daysOfWeek', async () => {
      const startDate = new Date(Date.UTC(2024, 2, 6, 23, 59, 59, 999));
      expect(() => {
        nextOneOnOneDate(
          tzCode,
          now,
          startDate,
          ScheduleType.MULTIPLE_PER_WEEK,
        );
      }).toThrowError();
    });
    test('Invalid daysOfWeek', async () => {
      const startDate = new Date(Date.UTC(2024, 2, 6, 23, 59, 59, 999));
      expect(() => {
        nextOneOnOneDate(
          tzCode,
          now,
          startDate,
          ScheduleType.MULTIPLE_PER_WEEK,
          [-1 as any],
        );
      }).toThrowError();
    });
    test('Start date is today', async () => {
      const next = nextOneOnOneDate(
        tzCode,
        now,
        now,
        ScheduleType.MULTIPLE_PER_WEEK,
        [3],
      );
      expect(next.reminderEventUpdate.date).toEqual('2024-03-06');
    });
    test('Start date is tomorrow', async () => {
      const next = nextOneOnOneDate(
        tzCode,
        now,
        addDays(now, 1),
        ScheduleType.MULTIPLE_PER_WEEK,
        [4],
      );
      expect(next.reminderEventUpdate.date).toEqual('2024-03-07');
    });
    test('Start date is yesterday', async () => {
      const next = nextOneOnOneDate(
        tzCode,
        now,
        addDays(now, -1),
        ScheduleType.MULTIPLE_PER_WEEK,
        [2],
      );
      expect(next.reminderEventUpdate.date).toEqual('2024-03-12');
    });
    test('Past start date, now is inbetween days of week', async () => {
      const next = nextOneOnOneDate(
        tzCode,
        addDays(now, -1),
        addDays(now, -12),
        ScheduleType.MULTIPLE_PER_WEEK,
        [1, 3, 5],
      );
      expect(next.reminderEventUpdate.date).toEqual('2024-03-06');
    });
    test('Past start date, now is before days of week', async () => {
      const next = nextOneOnOneDate(
        tzCode,
        addDays(now, -3),
        addDays(now, -12),
        ScheduleType.MULTIPLE_PER_WEEK,
        [1, 3, 5],
      );
      expect(next.reminderEventUpdate.date).toEqual('2024-03-04');
    });
    test('Future start date, now is in daysOfWeek', async () => {
      const next = nextOneOnOneDate(
        tzCode,
        now,
        addDays(now, 14),
        ScheduleType.MULTIPLE_PER_WEEK,
        [1, 3, 5],
      );
      expect(next.reminderEventUpdate.date).toEqual('2024-03-20');
    });
    test('Future start date, now is not in daysOfWeek', async () => {
      const next = nextOneOnOneDate(
        tzCode,
        now,
        addDays(now, 14),
        ScheduleType.MULTIPLE_PER_WEEK,
        [2, 4],
      );
      expect(next.reminderEventUpdate.date).toEqual('2024-03-21');
    });
    test('Future start date, now is past daysOfWeek', async () => {
      const next = nextOneOnOneDate(
        tzCode,
        now,
        addDays(now, 16),
        ScheduleType.MULTIPLE_PER_WEEK,
        [2, 4],
      );
      expect(next.reminderEventUpdate.date).toEqual('2024-03-26');
    });
  });
});

// Changes the date to be at the last ms of the given day,
// which matches how we expect inputs.
function toStartDate(date: Date): Date {
  const copy = new Date(date.valueOf());
  copy.setHours(23, 59, 59, 999);
  return date;
}
