/**
 * All cron expression and schedules assume server is running with timezone set to UTC
 */

export const DEFAULT_TIMEZONE = 'America/New_York';

export enum CronDayOfWeek {
  MONDAY = 1,
  TUESDAY = 2,
  WEDNESDAY = 3,
  THURSDAY = 4,
  FRIDAY = 5,
}

/** Create a daily cron job to be run at a specific hour UTC time */
export const createDailyCronAt = (hour: number) => `0 0 ${hour} * * 1-5`;
/** Create a weekly cron job to be run on a specific weekday at a specific hour UTC time */
export const createWeeklyCronAt = (dayOfWeek: CronDayOfWeek, hour: number) =>
  `0 0 ${hour} * * ${dayOfWeek}`;
