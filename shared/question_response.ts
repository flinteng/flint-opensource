import { IQuestion, QuestionToken } from './questions';
import { ISurveyParticipant, SurveyParticipantToken } from './surveys';
import { FeedbackToken, FeedbackVisibility, IEntity } from './types';

export type QuestionResponseToken = `qr_${string}`;

export interface IQuestionResponse extends IEntity {
  token: QuestionResponseToken;
  questionToken?: QuestionToken;
  question?: IQuestion;
  feedbackToken?: FeedbackToken;
  visibility?: FeedbackVisibility;
  text?: string;
  rating?: number;
  surveyParticipant?: ISurveyParticipant;
  surveyParticipantToken?: SurveyParticipantToken;
  createdDate: Date;
  updatedDate: Date;
  deletedDate?: Date;
}

export const isQuestionResponse = (obj: any): obj is IQuestionResponse => {
  return !!obj.token?.startsWith('qr_');
};
