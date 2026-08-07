import { QuestionToken } from '@shared/questions';

export const parseRatingQuestion = (
  state: Record<string, any>,
  questionToken: QuestionToken,
): number | null => {
  const parsedRating = parseInt(
    state[questionToken]?.input?.selected_option?.value,
  );
  return isNaN(parsedRating) ? null : parsedRating;
};
