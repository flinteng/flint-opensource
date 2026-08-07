import { parseReflectionResponses } from '@backend/common/slack/parseReflectionResponses';
import { IModalMetadata, renderModal } from '@backend/common/slack/renderModal';
import { renderQuestion } from '@backend/common/slack/renderQuestion';
import { QuestionSetsService } from '@backend/question_sets/question_sets.service';
import {
  createTextWithLinkBlocks,
  inputTextBlock,
  markdownBlock,
  textBlock,
} from '@backend/slack/blocks';
import {
  ButtonActionDetails,
  ViewChangeDetails,
  ViewSubmissionDetails,
} from '@backend/slack_interactions/InteractionsHandler';
import {
  SlackButtonAction,
  SlackViewStateChange,
  SlackViewSubmission,
} from '@backend/slack_interactions/decorators';
import {
  ButtonAction,
  ViewCallbackId,
} from '@backend/slack_interactions/interactions';
import { Injectable } from '@nestjs/common';
import { EventSource } from '@shared/events';
import { formatLongDate } from '@shared/formatLongDate';
import { IQuestion } from '@shared/questions';
import {
  IReflection,
  ReflectionState,
  ReflectionToken,
  UpdateReflectionRequest,
  productDetails,
} from '@shared/reflections';
import { IUser } from '@shared/types';
import { ModalView } from '@slack/web-api';
import ellipsize from 'ellipsize';

import { ReflectionsService } from './reflections.service';

const PRIVATE_NOTE_BLOCK_ID = 'private-note';

/*
Replaced by CycleReflectionSlackController (@backend/review-cycles/cycle-reflection.slack).
This can be deleted once all of the manager and self reviews
of the first cycle in production are closed.
*/
@Injectable()
export class ReflectionSlackController {
  constructor(
    private readonly reflectionsService: ReflectionsService,
    private readonly questionSetsService: QuestionSetsService,
  ) {}

  @SlackButtonAction(ButtonAction.SUBMIT_REFLECTION)
  async handleButtonAction({
    actionValue: reflectionToken,
    openModal,
    updateMessage,
    user,
  }: ButtonActionDetails<ReflectionToken>) {
    const reflection = await this.reflectionsService.getByToken(
      user,
      reflectionToken,
    );
    if (!reflection || !reflection.canEdit) {
      updateMessage([textBlock('This request is no longer active.')]);
      return;
    }
    const product = productDetails(reflection.productName);

    if (
      reflection.state === ReflectionState.COMPLETE ||
      reflection.state === ReflectionState.SHARED
    ) {
      const isSelfReflection =
        reflection.authorToken === reflection.receiverToken;
      const text = isSelfReflection
        ? `🙏 Your self ${product.lowerCase} has already been submitted and shared with your manager.`
        : `✅ Your ${product.lowerCase} of ${reflection.receiver.name} has already been submitted.`;
      const url = this.reflectionsService.reflectionUrl(reflectionToken);
      await updateMessage(createTextWithLinkBlocks({ text, url }));
      return;
    }

    const questions = await this.questionSetsService.getSortedQuestions(
      reflection.questionSetToken,
    );
    const view = renderReflectionModal(reflection, questions);
    await openModal<IReflectionModalMetadata>(view, { reflectionToken });
  }

  @SlackViewStateChange(ViewCallbackId.SUBMIT_REFLECTION_MODAL)
  async handleStateChange({
    user,
    metadata,
    state,
  }: ViewChangeDetails<IReflectionModalMetadata>) {
    const reflectionToken = metadata.reflectionToken;
    const reflection = await this.reflectionsService.getByToken(
      user,
      reflectionToken,
    );

    if (!reflection) {
      return;
    }
    await this.updateReflection(user, reflection, true /* draft */, state);
  }

  @SlackViewSubmission(ViewCallbackId.SUBMIT_REFLECTION_MODAL)
  async handleSubmission({
    user,
    state,
    metadata: { reflectionToken },
    updateMessage,
  }: ViewSubmissionDetails<IReflectionModalMetadata>) {
    const reflection = await this.reflectionsService.getByToken(
      user,
      reflectionToken,
    );

    if (!reflection) {
      // todo how can this happen?
      return;
    }
    const product = productDetails(reflection.productName);

    const isSelfReflection =
      reflection.authorToken === reflection.receiverToken;

    await this.updateReflection(user, reflection, false /* draft */, state);

    const message = isSelfReflection
      ? `🙏 Thanks! Your self ${product.lowerCase} has been submitted and shared with your manager.`
      : `✅ Your ${product.lowerCase} of ${reflection.receiver.name} has been submitted.`;

    await updateMessage([
      markdownBlock(message),
      {
        type: 'actions',
        elements: [
          {
            type: 'button',
            text: {
              type: 'plain_text',
              emoji: true,
              text: 'View in Flint',
            },
            url: this.reflectionsService.reflectionUrl(reflectionToken),
          },
        ],
      },
    ]);
  }

  private async updateReflection(
    currentUser: IUser,
    reflection: IReflection,
    draft: boolean,
    state: Record<string, any>,
  ) {
    const questionSet = await this.questionSetsService.getByToken(
      reflection.questionSetToken,
    );
    const responses = parseReflectionResponses(questionSet, state);
    const privateNote = state[PRIVATE_NOTE_BLOCK_ID]?.input?.value;
    const request: UpdateReflectionRequest = {
      draft,
      responses,
      textContext: '',
      privateNote: privateNote ?? '',
      tags: [],
    };
    await this.reflectionsService.update(
      currentUser,
      reflection.token,
      request,
      EventSource.SLACK,
    );
  }
}

export interface IReflectionModalMetadata extends IModalMetadata {
  reflectionToken: ReflectionToken;
}

function renderReflectionModal(
  reflection: IReflection,
  sortedQuestions: IQuestion[],
): ModalView {
  const isSelfReflection = reflection.receiverToken === reflection.authorToken;
  return isSelfReflection
    ? renderSelfReflectionModal(
        reflection.task.dueDate,
        reflection,
        sortedQuestions,
      )
    : renderManagerReflectionModal(
        reflection.receiver.name,
        reflection.task.dueDate,
        reflection,
        sortedQuestions,
      );
}

function renderSelfReflectionModal(
  dueDate: Date,
  {
    responses: existingResponses,
    privateNote: existingPrivateNote,
    includePrivateNote,
    productName,
  }: IReflection,
  questions: IQuestion[],
) {
  const product = productDetails(productName);
  const dueDateStr = formatLongDate(dueDate);

  return renderModal({
    title: `Self ${product.titleCase}`,
    viewCallbackId: ViewCallbackId.SUBMIT_REFLECTION_MODAL,
    submitText: 'Submit',
    blocks: [
      {
        block_id: 'instructions',
        type: 'section',
        text: {
          type: 'plain_text',
          text: `Submit your self ${product.lowerCase} by ${dueDateStr}. Your responses will be shared with your manager.`,
          emoji: true,
        },
      },
      ...questions.flatMap((question) => {
        const existingResponse = existingResponses?.find(
          (rr) => rr.questionToken === question.token,
        );
        return renderQuestion(question, {
          text: existingResponse?.content,
          rating: existingResponse?.rating,
        });
      }),
      includePrivateNote
        ? inputTextBlock({
            blockId: PRIVATE_NOTE_BLOCK_ID,
            initialValue: existingPrivateNote,
            label: 'Private Notes',
            required: false,
            notifyChanges: true,
            multiline: true,
          })
        : null,
    ].filter((b) => b),
  });
}

function renderManagerReflectionModal(
  receiverName: string,
  dueDate: Date,
  {
    responses: existingResponses,
    privateNote: existingPrivateNote,
    includePrivateNote,
    productName,
  }: IReflection,
  questions: IQuestion[],
): ModalView {
  const product = productDetails(productName);
  const slackMaxTitleLength = 24;
  const suffix = ` ${product.titleCase}`;
  const title =
    receiverName.length + suffix.length > slackMaxTitleLength
      ? ellipsize(receiverName, slackMaxTitleLength)
      : `${receiverName}${suffix}`;

  const dueDateStr = formatLongDate(dueDate);
  return renderModal({
    title,
    viewCallbackId: ViewCallbackId.SUBMIT_REFLECTION_MODAL,
    submitText: 'Submit',
    blocks: [
      {
        block_id: 'instructions',
        type: 'section',
        text: {
          type: 'plain_text',
          text: `Submit your responses by ${dueDateStr}. Your ${product.lowerCase} will be shared with ${receiverName}`,
          emoji: true,
        },
      },
      ...questions.flatMap((question) => {
        const existingResponse = existingResponses?.find(
          (rr) => rr.questionToken === question.token,
        );
        return renderQuestion(question, {
          text: existingResponse?.content,
          rating: existingResponse?.rating,
        });
      }),
      includePrivateNote
        ? inputTextBlock({
            blockId: PRIVATE_NOTE_BLOCK_ID,
            initialValue: existingPrivateNote,
            label: 'Private Notes',
            required: false,
            notifyChanges: true,
            multiline: true,
          })
        : null,
      {
        type: 'context',
        elements: [
          {
            type: 'mrkdwn',
            text: `Submitting this ${product.lowerCase} will not immediately share it with ${receiverName}. You'll share it at the end of the cycle.`,
          },
        ],
      },
    ].filter((b) => b),
  });
}
