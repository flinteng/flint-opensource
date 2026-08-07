import { IQuestionResponse } from './question_response';

export interface UserFeedbackResponse
  extends Required<Pick<IQuestionResponse, 'questionToken' | 'visibility'>>,
    Pick<IQuestionResponse, 'text' | 'rating'> {}
