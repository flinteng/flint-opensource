import { SupportedTimezone, date } from './timezones';
import { OrganizationToken } from './types';

export enum ScheduledEventType {
  SURVEY = 'SURVEY',
  REVIEW_CYCLE = 'REVIEW_CYCLE',
  REVIEW_CYCLE_BATCH = 'REVIEW_CYCLE_BATCH',
  ONE_ON_ONE = 'ONE_ON_ONE',
}

export type ScheduledEventToken = `se_${string}`;

export type IScheduledEvent = IManualScheduledEvent | IAutoScheduledEvent;

export const isAutoScheduleEvent = (
  event: any,
): event is IAutoScheduledEvent => {
  return !event.manual;
};

export interface IManualScheduledEvent {
  token: ScheduledEventToken;
  manual: true;
  date: string;
  organizationToken: OrganizationToken;
  processedDate?: Date;
}

export interface IAutoScheduledEvent {
  token: ScheduledEventToken;
  manual: false;
  date: string;
  hour: number;
  timezone: SupportedTimezone;
  type: ScheduledEventType;
  jobPayload: string; // serialized JSON string
  organizationToken: OrganizationToken;
  processedDate?: Date;
}

export const eventDate = (event: IAutoScheduledEvent) => {
  return date(event.date, event.hour, event.timezone);
};

export interface IRawScheduledEvent {
  token: ScheduledEventToken;
  manual: boolean;
  date: string;
  hour?: number;
  timezone?: SupportedTimezone;
  type?: ScheduledEventType;
  jobPayload?: string; // serialized JSON string
  organizationToken: OrganizationToken;
  processedDate?: Date;
  error?: string;
}

export type ScheduledEventUpdate =
  | IManualScheduledEventUpdate
  | IAutoScheduledEventUpdate;

export type IManualScheduledEventUpdate = Pick<
  IManualScheduledEvent,
  'date' | 'manual'
>;

export type IAutoScheduledEventUpdate = Pick<
  IAutoScheduledEvent,
  'date' | 'manual' | 'hour' | 'timezone'
>;
