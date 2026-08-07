import { QuestionToken } from '@shared/questions';
import { put } from '@web/common/api';

export function sortSurveyQuestions(
  questionPositions: Record<QuestionToken, number>,
) {
  return put<Record<`q_${string}`, number>>(
    `/questions/positions`,
    questionPositions,
  );
}
