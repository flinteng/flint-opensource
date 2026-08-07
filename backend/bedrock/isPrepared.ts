import { BedrockMechanism, IBedrockRun } from '@shared/bedrock';
import { exhaustiveCheck } from '@shared/exhaustiveCheck';

export const isPrepared = (
  run: IBedrockRun,
  mechanism: BedrockMechanism,
): boolean => {
  switch (mechanism) {
    case 'journal':
      return !!run.journal;
    case 'dm':
      return !!run.blocks;
    default:
      exhaustiveCheck(mechanism);
  }
};

export const isSent = (
  run: IBedrockRun,
  mechanism: BedrockMechanism,
): boolean => {
  switch (mechanism) {
    case 'journal':
      return !!run.journalSentAt;
    case 'dm':
      return !!run.blocksSentAt;
    default:
      exhaustiveCheck(mechanism);
  }
};
