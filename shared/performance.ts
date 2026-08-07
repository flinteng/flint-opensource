import { ChatCompletionToken, IChatCompletion } from './completions';
import { QuestionToken } from './questions';
import { IUser, OrganizationToken, UserToken } from './types';

export interface IPerformanceSummary {
  token: PerformanceSummaryToken;
  user: IUser;
  name?: string;
  startDate: string;
  endDate: string;
  entriesJson?: string;
  responses: IPerformanceSummaryResponse[];
  organizationToken: OrganizationToken;
  hiddenDate?: Date;
  createdDate: Date;
  updatedDate: Date;
  deletedDate?: Date;
}

export interface ICreatePerformanceSummary {
  name?: string;
  startDate: string;
  endDate: string;
  userToken: UserToken;
  entriesJson?: string;
}

export interface IPerformanceSummaryResponse {
  token: PerformanceSummaryResponseToken;
  questionToken: QuestionToken;
  prompt: string;
  response: string;
  organizationToken: OrganizationToken;
  summary: IPerformanceSummary;
  completion: IChatCompletion;
  createdDate: Date;
  updatedDate: Date;
}

export interface ICreatePerformanceSummaryResponse {
  questionToken: QuestionToken;
  completionToken: ChatCompletionToken;
  response: string;
  prompt?: string;
}

export type PerformanceSummaryToken = `ps_${string}`;
export type PerformanceSummaryResponseToken = `psr_${string}`;
