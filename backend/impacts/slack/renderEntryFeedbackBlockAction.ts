import { TaskToken } from '@shared/types';
import { Button } from '@slack/types';

import { ButtonAction } from '../../slack_interactions/interactions';

export function renderEntryFeedbackBlockAction(taskToken: TaskToken): Button {
  return {
    type: 'button',
    text: {
      type: 'plain_text',
      text: 'Give Feedback',
      emoji: true,
    },
    style: 'primary',
    action_id: ButtonAction.GIVE_ENTRY_FEEDBACK_ACTION,
    value: taskToken,
  };
}
