import { ButtonAction } from '@backend/slack_interactions/interactions';
import { Button } from '@slack/types';

/**
 * @deprecated Use actionButton() instead
 */
export const renderActionButton = (
  id: ButtonAction,
  text: string,
  value?: string,
  style: Button['style'] = 'primary',
): Button => ({
  type: 'button',
  text: {
    type: 'plain_text',
    text,
    emoji: true,
  },
  style,
  action_id: id,
  value,
});
