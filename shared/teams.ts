import { IOneOnOneMetrics } from './one-on-one';
import { IUser, UserMap, UserToken } from './types';

export interface IUserImpactMetrics extends IOneOnOneMetrics {
  numberOfEntries?: number;
  lastEntryDate?: Date | string;
  feedbackReceived?: number;
  feedbackGiven?: number;
}

export interface IUserDetails {
  isManager: boolean;
}

export type UserImpactMetricsMap = Record<UserToken, IUserImpactMetrics>;
export type UserDetailsMap = Record<UserToken, IUserDetails>;

export interface ITeamMetricsResponse {
  metrics: UserImpactMetricsMap;
  userMap: UserMap;
}

export interface GetManagersResponse {
  managers: IUser[];
}

export enum TeamSource {
  MANUAL = 'MANUAL',
  WORKDAY = 'WORKDAY',
}
