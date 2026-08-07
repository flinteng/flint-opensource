import { actionButton, linkButton } from '@backend/slack/blocks';

import { ButtonAction } from '../slack_interactions/interactions';
import { suggestEntryUrl } from './urls';

export const suggestEntryButton = actionButton(
  ButtonAction.SUGGEST_ENTRY,
  'Suggest an Entry',
);

export const suggestInFlintButton = linkButton(
  suggestEntryUrl,
  'Suggest in Flint',
);
