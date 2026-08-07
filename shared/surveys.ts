import { sortBy } from 'lodash';

import { IQuestionResponse } from './question_response';
import { IQuestion, QuestionToken } from './questions';
import { RatingTrend, RatingTrendMap } from './rating_scales';
import { IScheduledEvent } from './scheduled_event';
import {
  IOrganization,
  ITeam,
  IUser,
  OrganizationToken,
  TeamToken,
  UserMapItem,
  UserToken,
} from './types';

export enum SurveyType {
  BASIC = 'BASIC',
  CHECK_IN = 'CHECK_IN',
}

export enum SurveyRecurrence {
  WEEKLY = 'WEEKLY',
  BIWEEKLY = 'BIWEEKLY',
}

export const SurveyTypeLabels = {
  [SurveyType.BASIC]: 'survey',
  [SurveyType.CHECK_IN]: 'check-in',
};

export enum SurveySectionType {
  ONE_ON_ONE_PREPAREDNESS = 'ONE_ON_ONE_PREPAREDNESS',
}

export const isSurveySectionType = (
  section: any,
): section is SurveySectionType => {
  return Object.values(SurveySectionType).includes(section);
};

export type SurveyCycleToken = `sc_${string}`;

export interface ISurveyCycle {
  token: SurveyCycleToken;
  name: string;
  anonymous: boolean;
  ownerToken?: UserToken;
  owner?: IUser;
  participants: ISurveyParticipant[];
  questions: IQuestion[];
  sortedSections: Array<QuestionToken | SurveySectionType>;
  organizationToken: OrganizationToken;
  correlationToken?: SurveyCycleToken;
  type: SurveyType;
  startEvent: IScheduledEvent;
  reminderEvent?: IScheduledEvent;
  finalReminderEvent?: IScheduledEvent;
  endEvent: IScheduledEvent;
  startedDate?: Date;
  endedDate?: Date;
  recurrence?: SurveyRecurrence;
}

export type SurveyParticipantToken = `sp_${string}`;

export interface ISurveyParticipant {
  token: SurveyParticipantToken;
  organizationToken: OrganizationToken;
  organization: IOrganization;
  cycleToken: SurveyCycleToken;
  cycle: ISurveyCycle;
  userToken: UserToken;
  user: IUser;
  responses?: IQuestionResponse[];
  submittedDate?: Date;
  createdDate: Date;
  updatedDate: Date;
  deletedDate?: Date;
}

export interface ListSurveyCyclesResponse {
  cycles: ISurveyCycle[];
}

export interface ISurveyDetails {
  surveyCycle: ISurveyCycle;
  participants?: ISurveyParticipant[];
  summaries?: Record<QuestionToken, any>;
  participantRatingTrendMaps?: Record<UserToken, RatingTrendMap>;
  participantMap?: Record<SurveyParticipantToken, IUser>;
  averageRatingTrendMap: Record<QuestionToken, RatingTrend>;
  totalParticipants: number;
}

export interface ISurveySummaryResponse {
  surveyCycle: ISurveyCycle;
  summaries: any;
  averageRatingTrendMap: Record<QuestionToken, RatingTrend>;
  totalParticipants: number;
}

export interface ITeamSurveySummaryResponse {
  surveyCycle: ISurveyCycle;
  summaries: any;
  participants: ISurveyParticipant[];
  participantRatingTrendMaps: Record<`u_${string}`, RatingTrendMap> | undefined;
  participantMap: Record<UserToken, any>;
  averageRatingTrendMap: Record<UserToken, any>;
  totalParticipants: number;
}

export interface ISurveySummaryRow {
  token: SurveyCycleToken;
  name: string;
  startedDate?: Date | string;
  endedDate?: Date | string;
  numQuestions: number;
  numParticipants: number;
  numSubmitted: number;
  owner?: UserMapItem;
}

export interface IListSurveysResponse {
  rows: ISurveySummaryRow[];
}

export const sortedSurveyQuestions = ({
  questions,
  sortedSections,
}: Pick<ISurveyCycle, 'questions' | 'sortedSections'>) => {
  const questionPositions: Record<QuestionToken, number> = {};
  sortedSections.forEach((token, index) => {
    questionPositions[token] = index;
  });

  return sortBy(questions, (question) => questionPositions[question.token]);
};

export interface ISurveyCycleTeamsResponse {
  surveyCycle: ISurveyCycle;
  teamSummaries: Record<TeamToken, ISurveyCycleTeamSummary>;
}

export interface ISurveyCycleTeamSummary {
  team?: ITeam;
  totalCompleted: number;
  totalParticipants: number;
}

export interface IExportRatingResponseRow {
  questionNum: string | number;
  questionText: string;
  responseCountTotal?: string | number;
  responseCount1?: string | number;
  responseCount2?: string | number;
  responseCount3?: string | number;
  responseCount4?: string | number;
  responseCount5?: string | number;
  responseAverage?: string | number;
}

export interface IExportQualitativeResponseRow {
  questionNum: string | number;
  questionText: string;
  responseText: string;
}

export interface IExportIndividualResponseRow {
  participant: string;
  questionNum: string | number;
  questionText: string;
  responseRating?: string | number;
  responseText?: string;
}

export interface IExportTrendQuestion {
  questionText: string;
  rows: IExportTrendRow[];
}

export interface IExportTrendRow {
  surveyDate: string;
  averageRating: string | number;
  responseCount: string | number;
  participantCount: string | number;
}

export interface IEngagementSummary {
  participantSummary: IEngagementParticipantSummary;
  questionSummaries: IEngagementQuestionSummary[];
  managerName?: string;
}

export interface IEngagementParticipantSummary {
  totalSubmissions?: number;
  totalParticipants?: number;
  percentParticipation?: number;
}

export interface IEngagementQuestionSummary {
  questionText: string;
  totalSubmissions?: number;
  percentFavorable?: number;
  percentNeutral?: number;
  percentUnfavorable?: number;
  textResponses?: string[];
}

export enum SurveyExportType {
  RATINGS = 'RATINGS',
  QUALITATIVE = 'QUALITATIVE',
  INDIVIDUAL = 'INDIVIDUAL',
  TRENDS = 'TRENDS',
  ENGAGEMENT = 'ENGAGEMENT',
}
