import { IModalMetadata, renderModal } from '@backend/common/slack/renderModal';
import { renderQuestion } from '@backend/common/slack/renderQuestion';
import { renderSelectVisiblity } from '@backend/common/slack/renderSelectVisiblity';
import { markdownBlock, textBlock } from '@backend/slack/blocks';
import { ViewCallbackId } from '@backend/slack_interactions/interactions';
import { IQuestion, QuestionToken } from '@shared/questions';
import { IDraftResponse, TaskToken } from '@shared/types';
import { ModalView, SectionBlock } from '@slack/web-api';

export interface IGiveFeedbackModalMetadata extends IModalMetadata {
  assignedTaskToken: TaskToken;
}

export function renderGiveFeedbackModal(
  receiverName: string,
  feedbackRequestText: string,
): ModalView {
  return renderModal({
    title: 'Give Feedback',
    submitText: 'Submit',
    viewCallbackId: ViewCallbackId.GIVE_FEEBACK_MODAL,
    blocks: [
      {
        block_id: 'instructions',
        type: 'section',
        text: {
          type: 'plain_text',
          text: `Provide feedback about ${receiverName}.`,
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
      {
        block_id: 'feedback',
        type: 'input',
        element: {
          type: 'plain_text_input',
          multiline: true,
          action_id: 'input',
        },
        label: {
          type: 'plain_text',
          text: 'Your Feedback',
          emoji: true,
        },
        optional: false,
      },
      renderSelectVisiblity('visibility', receiverName),
    ],
  });
}

export function renderGiveTemplateFeedbackModal({
  receiverName,
  initialValues,
  context,
  questions,
  instructions,
}: {
  receiverName: string;
  initialValues: Record<QuestionToken, Pick<IDraftResponse, 'text' | 'rating'>>;
  context?: string;
  questions: IQuestion[];
  instructions: string;
}): ModalView {
  const contextBlocks: SectionBlock[] = context
    ? [
        markdownBlock(
          `*Project*\nThey would like feedback about their work on this project:\n${context}`,
        ),
        textBlock(' '),
      ]
    : [];

  return renderModal({
    title: 'Give Feedback',
    submitText: 'Submit',
    viewCallbackId: ViewCallbackId.GIVE_FEEBACK_MODAL,
    blocks: [
      {
        block_id: 'instructions',
        type: 'section',
        text: {
          type: 'plain_text',
          text: instructions,
          emoji: true,
        },
      },
      ...contextBlocks,
      ...questions.flatMap((question) =>
        renderQuestion(question, initialValues[question.token], receiverName),
      ),
    ],
  });
}
