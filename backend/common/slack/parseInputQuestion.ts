import { QuestionToken } from '@shared/questions';

export const parseInputQuestion = (
  state: Record<string, any>,
  questionToken: QuestionToken,
): string => {
  return (state[questionToken]?.input?.value as string) ?? '';
};
