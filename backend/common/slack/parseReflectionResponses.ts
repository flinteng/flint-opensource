import { QuestionType } from '@shared/QuestionType';
import { IQuestionSet, sortQuestions } from '@shared/questionSets';
import { ReflectionResponseInput } from '@shared/reflections';

import { parseInputQuestion } from './parseInputQuestion';
import { parseRankings } from './parseRankings';
import { parseRatingQuestion } from './parseRatingQuestion';

export const parseReflectionResponses = (
  questionSet: IQuestionSet,
  state: Record<string, any>,
): ReflectionResponseInput[] => {
  const responses: ReflectionResponseInput[] = [];
  const sortedQuestions = sortQuestions(questionSet);
  for (const question of sortedQuestions) {
    if (question.type === QuestionType.OPEN_ENDED) {
      responses.push({
        type: 'text',
        questionToken: question.token,
        question,
        content: parseInputQuestion(state, question.token),
      });
    } else if (question.type === QuestionType.RATING) {
      responses.push({
        type: 'rating',
        questionToken: question.token,
        question,
        rating: parseRatingQuestion(state, question.token),
      });
    } else if (question.type === QuestionType.MULTIPLE_CHOICE) {
      responses.push({
        type: 'multiple_choice',
        questionToken: question.token,
        question,
        rating: parseRatingQuestion(state, question.token),
      });
    } else if (question.type === QuestionType.RANK) {
      responses.push({
        type: 'rank',
        questionToken: question.token,
        question,
        ranking: parseRankings(question, state),
      });
    }
  }

  return responses;
};
