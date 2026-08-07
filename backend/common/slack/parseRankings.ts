import { IRankQuestion, RankingResponse } from '@shared/questions';

export const parseRankings = (
  question: IRankQuestion,
  state: Record<string, any>,
) => {
  const blockIds = Object.keys(state);
  const ranking: RankingResponse = {};
  for (const blockId of blockIds) {
    if (!blockId.startsWith(question.token)) {
      continue;
    }

    const [, optionToken] = blockId.split(':');
    const stringValue = state[blockId]?.input?.selected_option?.value;
    if (stringValue) {
      ranking[optionToken] = parseInt(stringValue);
    }
  }

  return ranking;
};
