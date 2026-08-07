import { IModalMetadata } from '@backend/common/slack/renderModal';
import { renderQuestion } from '@backend/common/slack/renderQuestion';
import { renderSelectVisiblity } from '@backend/common/slack/renderSelectVisiblity';
import {
  QuestionToken,
  impactOpportunityQuestion,
  impactStrengthQuestion,
} from '@shared/questions';
import { TaskToken } from '@shared/types';
import { KnownBlock } from '@slack/web-api';

import { renderError } from '../../common/slack/renderError';

export interface IEntryFeedbackModalMetadata extends IModalMetadata {
  assignedTaskToken: TaskToken;
}

export function renderEntryFeedbackModalBlock(
  receiverName: string,
  feedbackRequestText: string,
  initialValues?: Record<QuestionToken, string>,
  errorMessage?: string,
): KnownBlock[] {
  const strengthVisibilityQuestionToken = `${impactStrengthQuestion.token}_visibility`;
  const opportunityVisibilityQuestionToken = `${impactOpportunityQuestion.token}_visibility`;
  const blocks: KnownBlock[] = [
    {
      block_id: 'instructions',
      type: 'section',
      text: {
        type: 'plain_text',
        text: `${receiverName} has requested your feedback:`,
        emoji: true,
      },
    },
    {
      block_id: 'feedback_request',
      type: 'rich_text',
      elements: [
        {
          type: 'rich_text_quote',
          elements: [
            {
              type: 'text',
              text: feedbackRequestText,
            },
          ],
        },
      ],
    } as any,
  ];
  if (errorMessage) {
    blocks.push(renderError(errorMessage));
  }
  blocks.push(
    ...renderQuestion(impactStrengthQuestion, {
      text: initialValues[impactStrengthQuestion.token],
    }),
  );
  blocks.push(
    renderSelectVisiblity(
      strengthVisibilityQuestionToken,
      receiverName,
      initialValues[strengthVisibilityQuestionToken],
    ),
  );
  blocks.push(
    ...renderQuestion(impactOpportunityQuestion, {
      text: initialValues[impactOpportunityQuestion.token],
    }),
  );
  blocks.push(
    renderSelectVisiblity(
      opportunityVisibilityQuestionToken,
      receiverName,
      initialValues[opportunityVisibilityQuestionToken],
    ),
  );
  return blocks;
}
