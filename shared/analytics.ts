import { AlignmentState } from '@shared/alignment';
import { TeamToken, UserToken } from '@shared/types';

import { ScheduleType } from './one-on-one';

export interface ITeamGoalMetrics {
  goalsOnTrack: number;
  goalsAtRisk: number;
  goalsOffTrack: number;
}
export interface ITeamJournalAlignmentMetrics {
  journalAlignmentOnTrack: number;
  journalAlignmentAtRisk: number;
  journalAlignmentOffTrack: number;
}
export interface ITeamOneOnOneAlignmentMetrics {
  oneOnOnesAlignmentOnTrack: number;
  oneOnOnesAlignmentAtRisk: number;
  oneOnOnesAlignmentOffTrack: number;
}
export interface ITeamOneOnOneMetrics {
  oneOnOnesScheduled: number;
  oneOnOnesUsersWithCompleted: number;
}

export interface ITeamManagerOneOnOneMetrics {
  managerOneOnOnesScheduled: number;
}
export interface DateBucket {
  startDate: Date;
  entryCount: number;
}
export interface ILabeledMetric {
  label: string;
  value: number;
  color?: string;
}
export interface ITeamJournalMetrics {
  journalWeeklyUsage: ILabeledMetric[];
  journalUsersWithEntries: number;
}
export interface ITeamCheckinsMetrics {
  checkinWeeklyUsage: ILabeledMetric[];
  usersWithCheckins: number;
  usersAsParticipants: number;
}
export interface ITeamMetrics
  extends ITeamGoalMetrics,
    ITeamOneOnOneMetrics,
    ITeamJournalMetrics,
    ITeamJournalAlignmentMetrics,
    ITeamOneOnOneAlignmentMetrics,
    ITeamManagerOneOnOneMetrics,
    ITeamCheckinsMetrics {
  userCount: number;
}

export interface IUserGoalMetrics {
  goalsOnTrack: number;
  goalsAtRisk: number;
  goalsOffTrack: number;
}

export interface IUserJournalAlignmentMetrics {
  journalAlignment: AlignmentState;
}

export interface IUserOneOnOneMetrics {
  oneOneOnesScheduled: number;
  oneOneOnesCompleted: number;
}

export interface IUserOneOnOneAlignmentMetrics {
  oneOnOnesAlignment: AlignmentState;
}

export interface IUserJournalMetrics {
  journalWeeklyUsage: ILabeledMetric[];
  journalActivity: boolean;
}

export interface IUserManagerOneOnOneMetrics {
  managerOneOnOnesCompleted: number;
  schedule: ScheduleType | undefined;
}
export interface IUserCheckinsMetrics {
  checkinWeeklyUsage: ILabeledMetric[];
  checkinActivity: boolean;
  checkinParticipant: boolean;
}

export interface IUserMetrics
  extends IUserGoalMetrics,
    IUserOneOnOneAlignmentMetrics,
    IUserJournalAlignmentMetrics,
    IUserOneOnOneMetrics,
    IUserJournalMetrics,
    IUserManagerOneOnOneMetrics,
    IUserCheckinsMetrics {}

export type UserMetrics = Record<UserToken, IUserMetrics>;
export type TeamMetrics = Record<TeamToken, ITeamMetrics>;
export enum MetricType {
  GOALS = 'GOALS',
  JOURNAL_ALIGNMENT = 'JOURNAL_ALIGNMENT',
  ONE_ON_ONES_USERS_WITH_COMPLETED = 'ONE_ON_ONES_USERS_WITH_COMPLETED',
  ONE_ON_ONES_ALIGNMENT = 'ONE_ON_ONES_ALIGNMENT',
  JOURNAL_WEEKLY_ENTRIES = 'JOURNAL_ENTRIES_PER_WEEK',
  JOURNAL_USER_WITH_ENTRIES = 'JOURNAL_USER_WITH_ENTRIES',
  MANAGER_ONE_ON_ONES_SCHEDULED = 'MANAGER_ONE_ON_ONES',
  WEEKLY_CHECKINS = 'WEEKLY_CHECKINS',
  CHECKIN_ACTIVITY = 'CHECKIN_ACTIVITY',
}

export const MetricTypeLabels: Record<MetricType, string> = {
  [MetricType.GOALS]: 'Goals',
  [MetricType.ONE_ON_ONES_USERS_WITH_COMPLETED]: 'Employees Completing 1-on-1s',
  [MetricType.JOURNAL_WEEKLY_ENTRIES]: 'Weekly Journal Entries',
  [MetricType.JOURNAL_USER_WITH_ENTRIES]: 'Journal Activity',
  [MetricType.ONE_ON_ONES_ALIGNMENT]: '1-on-1s Alignment',
  [MetricType.JOURNAL_ALIGNMENT]: 'Accomplishments Alignment',
  [MetricType.MANAGER_ONE_ON_ONES_SCHEDULED]: 'Scheduled Manager 1-on-1s',
  [MetricType.WEEKLY_CHECKINS]: 'Weekly Check-ins',
  [MetricType.CHECKIN_ACTIVITY]: 'Check-in Activity',
};

export const MetricTypeDescriptions: Record<MetricType, string> = {
  [MetricType.GOALS]: 'Current status of non-archived goals',
  [MetricType.ONE_ON_ONES_USERS_WITH_COMPLETED]:
    'Count of employees who have completed a 1-on-1 in the last 2 weeks',
  [MetricType.JOURNAL_WEEKLY_ENTRIES]:
    'Total number of Journal entries logged each week, from Monday to Sunday over the past 6 weeks',
  [MetricType.WEEKLY_CHECKINS]:
    'Total number of check-ins each week, from Monday to Sunday over the past 6 weeks',
  [MetricType.JOURNAL_USER_WITH_ENTRIES]:
    'Count of employees who have logged at least one Journal entry in the last 2 weeks',
  [MetricType.CHECKIN_ACTIVITY]:
    'Count of employees who have submitted at least one check-in in the last 2 weeks',
  [MetricType.ONE_ON_ONES_ALIGNMENT]:
    'Current indicator values for the Regular 1-on-1s indicator',
  [MetricType.JOURNAL_ALIGNMENT]:
    'Current indicator values for the Accomplishments indicator',
  [MetricType.MANAGER_ONE_ON_ONES_SCHEDULED]:
    'Count of employees who have a 1-on-1  scheduled with their manager',
};

export const UserMetricTypeLabels: Record<MetricType, string> = {
  ...MetricTypeLabels,
  [MetricType.ONE_ON_ONES_USERS_WITH_COMPLETED]: 'Completed 1-on-1s',
  [MetricType.MANAGER_ONE_ON_ONES_SCHEDULED]: 'Scheduled Manager 1-on-1s',
};

export const UserMetricTypeDescriptions: Record<MetricType, string> = {
  ...MetricTypeDescriptions,
  [MetricType.ONE_ON_ONES_USERS_WITH_COMPLETED]:
    'Whether employee has completed a 1-on-1 in the last 2 weeks',
  [MetricType.JOURNAL_USER_WITH_ENTRIES]:
    'Whether employee has logged at least one Journal entry in the last 2 weeks',
  [MetricType.ONE_ON_ONES_ALIGNMENT]:
    'Current indicator value for the Regular 1-on-1s indicator',
  [MetricType.JOURNAL_ALIGNMENT]:
    'Current indicator value for the Accomplishments indicator',
  [MetricType.MANAGER_ONE_ON_ONES_SCHEDULED]:
    'Frequency of scheduled 1-on-1 with their manager',
};

// palette created from here: https://www.learnui.design/tools/data-color-picker.html

export const METRIC_COLORS = [
  '#003f5c',
  '#2f4b7c',
  '#665191',
  '#a05195',
  '#d45087',
  '#f95d6a',
  '#ff7c43',
  '#ffa600',
];
export const METRIC_RED = '#f35b4d';
export const METRIC_YELLOW = METRIC_COLORS[7];
export const METRIC_GREEN = '#1fbd00';
