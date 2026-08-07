import { IQuestionResponse } from '@shared/question_response';
import { IQuestion } from '@shared/questions';

import { parseInputQuestion } from './parseInputQuestion';
import { parseRatingQuestion } from './parseRatingQuestion';

export const parseQuestionResponse = (
  state: any,
  question: IQuestion,
): Partial<IQuestionResponse> => {
  const text = parseInputQuestion(state, question.token);
  const rating = parseRatingQuestion(state, question.token);

  return {
    questionToken: question.token,
    text,
    rating,
  };
};
