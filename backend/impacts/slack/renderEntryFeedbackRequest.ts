import { renderActionButton } from '@backend/common/slack/renderActionButton';
import { linkButton, markdownBlock } from '@backend/slack/blocks';
import { ButtonAction } from '@backend/slack_interactions/interactions';
import { TaskToken } from '@shared/types';
import { ActionsBlock, Button, KnownBlock, SectionBlock } from '@slack/types';
import slackifyMarkdown from 'slackify-markdown';

interface IEntryFeedbackRequestProps {
  taskToken: TaskToken;
  requestorName: string;
  entryTitle: string;
  entryDescription: string;
  entryWebUrl: string;
  submissionReceived?: boolean;
  alreadyComplete?: boolean;
}

export const renderEntryFeedbackRequest = ({
  taskToken,
  requestorName,
  entryTitle,
  entryDescription,
  entryWebUrl,
  submissionReceived,
  alreadyComplete,
}: IEntryFeedbackRequestProps): KnownBlock[] => {
  const messageBlock = markdownBlock(
    `:writing_hand: ${requestorName} would like to share their work and get your input\n*${entryTitle}*`,
  );
  const feedbackReceivedBlock = markdownBlock(
    '🙏Thank you! Your feedback was received.',
  );
  const alreadyCompleteBlock = markdownBlock(
    `✅ Your feedback for ${requestorName} has already been submitted.`,
  );
  const entryDescriptionBlock: SectionBlock = {
    block_id: 'feedback_request',
    type: 'section',
    text: {
      type: 'mrkdwn',
      text: slackifyMarkdown(entryDescription),
    },
  };
  const viewInFlintButton = linkButton(
    entryWebUrl,
    submissionReceived || alreadyComplete
      ? 'View in Flint'
      : 'Complete in Flint',
  );
  const giveFeedbackButton: Button = renderActionButton(
    ButtonAction.GIVE_ENTRY_FEEDBACK_ACTION,
    'Give Feedback',
    taskToken,
  );
  const actionsBlock: ActionsBlock = {
    type: 'actions',
    elements:
      !submissionReceived && !alreadyComplete
        ? [giveFeedbackButton, viewInFlintButton]
        : [viewInFlintButton],
  };

  const blocks: KnownBlock[] = [messageBlock];
  blocks.push(entryDescriptionBlock);
  if (submissionReceived) {
    blocks.push(feedbackReceivedBlock);
  }
  if (alreadyComplete) {
    blocks.push(alreadyCompleteBlock);
  }
  blocks.push(actionsBlock);

  return blocks;
};
