import { IScheduledEvent, ScheduledEventUpdate } from '@shared/scheduled_event';
import { addDays, format, getDay, nextDay } from 'date-fns';

export const cloneScheduledEvent = (
  scheduledEvent: IScheduledEvent,
  intervalDays?: number,
): ScheduledEventUpdate => {
  const eventDate = new Date(`${scheduledEvent.date}T12:00:00.000Z`);
  const currentDate = new Date();
  let nextDate: Date;
  if (intervalDays !== undefined) {
    const baseDate =
      eventDate.getTime() < currentDate.getTime() ? currentDate : eventDate;
    nextDate = addDays(baseDate, intervalDays);
  } else {
    nextDate =
      eventDate.getTime() < currentDate.getTime()
        ? nextDay(currentDate, getDay(eventDate))
        : nextDay(eventDate, getDay(eventDate));
  }
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-boolean-literal-compare
  if (scheduledEvent.manual === true) {
    return {
      date: format(nextDate, 'yyyy-MM-dd'),
      manual: true,
    };
  } else {
    return {
      date: format(nextDate, 'yyyy-MM-dd'),
      manual: false,
      hour: scheduledEvent.hour,
      timezone: scheduledEvent.timezone,
    };
  }
};
