import {
  IAutoScheduledEventUpdate,
  IManualScheduledEventUpdate,
  IScheduledEvent,
  ScheduledEventUpdate,
} from '@shared/scheduled_event';
import { SupportedTimezone } from '@shared/timezones';
import { useAuth } from '@web/auth/useAuth';
import { addDays, format, nextMonday } from 'date-fns';
import { get } from 'lodash';
import { Dispatch, SetStateAction, useState } from 'react';

export interface ScheduledEventState {
  manual: boolean;
  setManual: Dispatch<SetStateAction<boolean>>;

  date: string;
  setDate: Dispatch<SetStateAction<string>>;

  hour: number;
  setHour: Dispatch<SetStateAction<number>>;

  onChange: (newDate: string, newHour: number) => void;

  timezone?: SupportedTimezone;
  setTimezone: Dispatch<SetStateAction<SupportedTimezone>>;

  setAll: (event: IScheduledEvent) => void;
  getEntity: () => ScheduledEventUpdate;
}

export const useScheduledEvent = (
  initialEvent?: Partial<IScheduledEvent>,
): ScheduledEventState => {
  const { organization } = useAuth();
  const [manual, setManual] = useState(initialEvent?.manual ?? false);
  const [date, setDate] = useState(
    initialEvent?.date ??
      format(nextMonday(addDays(new Date(), 6)), 'yyyy-MM-dd'),
  );
  const [hour, setHour] = useState<number>(get(initialEvent, 'hour') ?? 9);
  const [timezone, setTimezone] = useState<SupportedTimezone | undefined>(
    (get(initialEvent, 'timezone') as SupportedTimezone) ??
      organization?.defaultTimezone,
  );
  const getEntity = () => {
    if (manual) {
      const scheduledEvent: IManualScheduledEventUpdate = {
        manual: true,
        date,
      };
      return scheduledEvent;
    }

    if (!timezone) {
      throw new Error('no timezone set');
    }
    const scheduledEvent: IAutoScheduledEventUpdate = {
      manual: false,
      date,
      hour,
      timezone,
    };
    return scheduledEvent;
  };
  const setAll = (event: IScheduledEvent) => {
    switch (event.manual) {
      case true: {
        setManual(true);
        setDate(event.date);
        setHour(9);
        setTimezone(organization?.defaultTimezone);
        break;
      }
      case false: {
        setManual(false);
        setDate(event.date);
        setHour(event.hour);
        setTimezone(event.timezone);
        break;
      }
    }
  };

  const onChange = (newDate: string, newHour: number) => {
    setDate(newDate);
    setHour(newHour);
  };

  return {
    manual,
    setManual,
    date,
    setDate,
    hour,
    setHour,
    timezone,
    setTimezone,
    getEntity,
    onChange,
    setAll,
  };
};
