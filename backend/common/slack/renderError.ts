import { SectionBlock } from '@slack/web-api';

export const renderError = (errorMessage: string): SectionBlock => ({
  type: 'section',
  text: {
    type: 'mrkdwn',
    text: `🚨 *${errorMessage}*`,
  },
});
