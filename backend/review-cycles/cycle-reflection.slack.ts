import { parseReflectionResponses } from '@backend/common/slack/parseReflectionResponses';
import { renderError } from '@backend/common/slack/renderError';
import { IModalMetadata, renderModal } from '@backend/common/slack/renderModal';
import { renderQuestion } from '@backend/common/slack/renderQuestion';
import { IEmailTemplateParams } from '@backend/email/email.service';
import { QuestionSetsService } from '@backend/question_sets/question_sets.service';
import {
  ReflectionsService,
  editReflectionUrl,
  reflectionUrl,
} from '@backend/reflections/reflections.service';
import {
  BlockBuilder,
  actionButton,
  createTextWithLinkBlocks,
  inputTextBlock,
  linkButton,
  markdownBlock,
  mrkdwnContextBlock,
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
import { IUserNotificationContent } from '@backend/user-notifications/user-notifications.service';
import { BadRequestException, Injectable } from '@nestjs/common';
import { EventSource } from '@shared/events';
import { formatLongDate } from '@shared/formatLongDate';
import { IQuestion, isRankQuestion, validateRanking } from '@shared/questions';
import {
  IReflection,
  ProductName,
  ReflectionResponseInput,
  ReflectionState,
  ReflectionToken,
  isRankResponse,
  productDetails,
} from '@shared/reflections';
import {
  UpdateCycleReflectionRequest,
  UpdateCycleReflectionResponse,
} from '@shared/review-cycles';
import { IUser } from '@shared/types';
import { Block, KnownBlock, ModalView } from '@slack/web-api';
import ellipsize from 'ellipsize';

import { ReviewsService } from './review.service';

const PRIVATE_NOTE_BLOCK_ID = 'private-note';

@Injectable()
export class CycleReflectionSlackController {
  constructor(
    private readonly reviewsService: ReviewsService,
    private readonly reflectionsService: ReflectionsService,
    private readonly questionSetsService: QuestionSetsService,
  ) {}

  @SlackButtonAction(ButtonAction.SUBMIT_CYCLE_REFLECTION)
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
      const url = reflectionUrl(reflectionToken);
      await updateMessage(createTextWithLinkBlocks({ text, url }));
      return;
    }

    const sortedQuestions = await this.questionSetsService.getSortedQuestions(
      reflection.questionSetToken,
    );
    const view = renderReflectionModal(reflection, sortedQuestions);
    await openModal<IReflectionModalMetadata>(view, { reflectionToken });
  }

  @SlackViewStateChange(ViewCallbackId.SUBMIT_CYCLE_REFLECTION_MODAL)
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

  @SlackViewSubmission(ViewCallbackId.SUBMIT_CYCLE_REFLECTION_MODAL)
  async handleSubmission({
    user,
    state,
    metadata,
    updateMessage,
  }: ViewSubmissionDetails<IReflectionModalMetadata>) {
    const { reflectionToken } = metadata;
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

    const { errors, result } = await this.updateReflection(
      user,
      reflection,
      false /* draft */,
      state,
    );
    if (errors) {
      const sortedQuestions = await this.questionSetsService.getSortedQuestions(
        reflection.questionSetToken,
      );
      return {
        response_action: 'update',
        view: renderSelfReflectionModal(
          reflection.receiver.name,
          sortedQuestions,
          reflection,
          errors,
          metadata,
        ),
      };
    } else if (!result) {
      throw new BadRequestException();
    }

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
            url: reflectionUrl(reflectionToken),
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
  ): Promise<{
    errors?: Record<string, string>;
    result?: UpdateCycleReflectionResponse | null;
  }> {
    const questionSet = await this.questionSetsService.getByToken(
      reflection.questionSetToken,
    );
    const responses = parseReflectionResponses(questionSet, state);
    const errors = draft ? undefined : validateResponses(responses);
    if (errors) {
      return { errors };
    }
    const privateNote = state[PRIVATE_NOTE_BLOCK_ID]?.input?.value;
    const request: UpdateCycleReflectionRequest = {
      draft,
      responses,
      textContext: '',
      privateNote: privateNote ?? '',
      tags: [],
    };
    const result = await this.reviewsService.updateCycleReflection(
      currentUser,
      reflection.token,
      request,
      EventSource.SLACK,
    );
    return { result };
  }
}

const validateResponses = (responses: ReflectionResponseInput[]) => {
  for (const response of responses) {
    const question = response.question;
    if (isRankResponse(response) && isRankQuestion(question)) {
      const { duplicates, missing } = validateRanking(
        question.rankingOptions,
        response.ranking,
      );

      // return first error encountered, in the future we may want all errors
      if (duplicates.size > 0) {
        return {
          [question.token]: 'Rank values can only be used once',
        };
      } else if (missing.size > 0) {
        return {
          [question.token]: 'A value must be provided for all options',
        };
      }
    }
  }
};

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
        reflection.receiver.name,
        sortedQuestions,
        reflection,
      )
    : renderManagerReflectionModal(
        reflection.receiver.name,
        reflection.task.dueDate,
        reflection,
        sortedQuestions,
      );
}

function renderSelfReflectionModal(
  receiverName: string,
  sortedQuestions: IQuestion[],
  {
    responses: existingResponses,
    privateNote: existingPrivateNote,
    includePrivateNote,
    productName,
  }: IReflection,
  errors?: Record<string, string>,
  metadata?: IReflectionModalMetadata,
) {
  const product = productDetails(productName);
  const blocks: Array<KnownBlock | Block> = [];
  if (errors) {
    blocks.push(renderError('Please fix errors below'));
  }

  blocks.push(
    ...sortedQuestions.flatMap((question) => {
      const existingResponse = existingResponses?.find(
        (rr) => rr.questionToken === question.token,
      );
      return renderQuestion(
        question,
        {
          text: existingResponse?.content,
          rating: existingResponse?.rating,
          ranking: existingResponse?.ranking,
        },
        receiverName,
        errors?.[question.token],
      );
    }),
  );
  if (includePrivateNote) {
    blocks.push(
      inputTextBlock({
        blockId: PRIVATE_NOTE_BLOCK_ID,
        initialValue: existingPrivateNote,
        label: 'Private Notes',
        required: false,
        notifyChanges: true,
        multiline: true,
      }),
    );
  }

  blocks.push(
    mrkdwnContextBlock('Your responses will be shared with your manager.'),
  );
  return renderModal({
    title: `Self ${product.titleCase}`,
    metadata,
    viewCallbackId: ViewCallbackId.SUBMIT_CYCLE_REFLECTION_MODAL,
    submitText: 'Submit',
    blocks,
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
  sortedQuestions: IQuestion[],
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
    viewCallbackId: ViewCallbackId.SUBMIT_CYCLE_REFLECTION_MODAL,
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
      ...sortedQuestions.flatMap((question) => {
        const existingResponse = existingResponses?.find(
          (rr) => rr.questionToken === question.token,
        );
        return renderQuestion(
          question,
          {
            text: existingResponse?.content,
            rating: existingResponse?.rating,
          },
          receiverName,
        );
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

export function renderSelfReflectionCreated(
  reflectionToken: ReflectionToken,
  selfReviewEndDate: Date,
  productName: ProductName,
  webOnly: boolean,
): IUserNotificationContent {
  const product = productDetails(productName);
  const dueDate = formatLongDate(selfReviewEndDate);
  const dateMessage = selfReviewEndDate ? ` Submit by ${dueDate}.` : ``;
  const email: IEmailTemplateParams = {
    subject: `It's time to write your self ${product.lowerCase}`,
    message: `It's time to write your self ${product.lowerCase} for this cycle.${dateMessage}`,
    buttonText: `Complete Self ${product.titleCase}`,
    buttonLink: editReflectionUrl(reflectionToken),
  };

  const slack = new BlockBuilder()
    .text(email.message)
    .actions(
      webOnly
        ? [linkButton(email.buttonLink, email.buttonText, 'primary')]
        : [
            actionButton(
              ButtonAction.SUBMIT_CYCLE_REFLECTION,
              email.buttonText,
              reflectionToken,
            ),
            linkButton(email.buttonLink),
          ],
    )
    .getBlocks();

  return { slack, email };
}

export function renderSelfReflectionReminder(
  reflectionToken: ReflectionToken,
  selfReviewEndDate: Date,
  due: boolean,
  productName: ProductName,
  webOnly: boolean,
): IUserNotificationContent {
  const product = productDetails(productName);
  const dueDate = due
    ? 'the end of the day'
    : formatLongDate(selfReviewEndDate);
  const dateMessage = selfReviewEndDate ? ` by ${dueDate}` : ``;
  const message = `Remember to submit your self ${product.lowerCase}${dateMessage}.`;
  const buttonText = `Complete Self ${product.titleCase}`;
  const buttonLink = editReflectionUrl(reflectionToken);
  const slack = new BlockBuilder()
    .text(message)
    .actions(
      webOnly
        ? [linkButton(buttonLink, buttonText, 'primary')]
        : [
            actionButton(
              ButtonAction.SUBMIT_CYCLE_REFLECTION,
              buttonText,
              reflectionToken,
            ),
            linkButton(buttonLink),
          ],
    )
    .getBlocks();
  const email: IEmailTemplateParams = {
    subject: `Remember to submit your self ${product.lowerCase}`,
    message,
    buttonLink,
    buttonText,
  };

  return { slack, email };
}

export function renderSelfReflectionOverdue(
  reflectionToken: ReflectionToken,
  productName: ProductName,
  webOnly: boolean,
): IUserNotificationContent {
  const product = productDetails(productName);

  const message = `Your self ${product.lowerCase} is overdue. Complete it now.`;
  const buttonText = `Complete Self ${product.titleCase}`;
  const buttonLink = editReflectionUrl(reflectionToken);
  const slack = new BlockBuilder()
    .text(message)
    .actions(
      webOnly
        ? [linkButton(buttonLink, buttonText, 'primary')]
        : [
            actionButton(
              ButtonAction.SUBMIT_CYCLE_REFLECTION,
              buttonText,
              reflectionToken,
            ),
            linkButton(buttonLink),
          ],
    )
    .getBlocks();
  const email: IEmailTemplateParams = {
    subject: `Your self ${product.lowerCase} is overdue`,
    message,
    buttonLink,
    buttonText,
  };

  return { slack, email };
}

export function renderManagerReflectionCreated(
  reflection: IReflection,
  receiverName: string,
  managerReviewEndDate: Date,
  webOnly: boolean,
): IUserNotificationContent {
  const product = productDetails(reflection.productName);
  const dueDate = formatLongDate(managerReviewEndDate);
  const dateMessage = managerReviewEndDate ? ` Complete by ${dueDate}.` : ``;
  const email: IEmailTemplateParams = {
    subject: `It's time to provide your ${product.lowerCase} ${product.preposition} ${receiverName}`,
    message: `It's time to provide your ${product.lowerCase} ${product.preposition} ${receiverName}.${dateMessage}`,
    buttonText: `Complete ${product.titleCase}`,
    buttonLink: editManagerReviewUrl(reflection),
  };
  const slack = new BlockBuilder()
    .text(email.message)
    .actions(
      webOnly
        ? [linkButton(email.buttonLink, email.buttonText, 'primary')]
        : [
            actionButton(
              ButtonAction.SUBMIT_CYCLE_REFLECTION,
              email.buttonText,
              reflection.token,
            ),
            linkButton(email.buttonLink),
          ],
    )
    .getBlocks();

  return { slack, email };
}

export function renderManagerReflectionReminder(
  reflection: IReflection,
  receiverName: string,
  managerReviewEndDate: Date,
  due: boolean,
  webOnly,
): IUserNotificationContent {
  const product = productDetails(reflection.productName);
  const dueDate = due
    ? 'the end of the day'
    : formatLongDate(managerReviewEndDate);
  const dateMessage = managerReviewEndDate ? ` by ${dueDate}` : ``;
  const email: IEmailTemplateParams = {
    subject: `Remember to submit your ${product.lowerCase} ${product.preposition} ${receiverName}`,
    message: `Remember to submit your ${product.lowerCase} ${product.preposition} ${receiverName}${dateMessage}.`,
    buttonText: `Complete ${product.titleCase}`,
    buttonLink: editManagerReviewUrl(reflection),
  };
  const slack = new BlockBuilder()
    .text(email.message)
    .actions(
      webOnly
        ? [linkButton(email.buttonLink, email.buttonText, 'primary')]
        : [
            actionButton(
              ButtonAction.SUBMIT_CYCLE_REFLECTION,
              email.buttonText,
              reflection.token,
            ),
            linkButton(email.buttonLink),
          ],
    )
    .getBlocks();

  return { slack, email };
}

export function renderManagerReflectionOverdue(
  reflection: IReflection,
  receiverName: string,
  webOnly: boolean,
) {
  const product = productDetails(reflection.productName);
  const email: IEmailTemplateParams = {
    subject: `Your ${product.lowerCase} ${product.preposition} ${receiverName} is overdue`,
    message: `Your ${product.lowerCase} ${product.preposition} ${receiverName} is overdue. Complete it now.`,
    buttonText: `Complete ${product.titleCase}`,
    buttonLink: editManagerReviewUrl(reflection),
  };
  const slack = new BlockBuilder()
    .text(email.message)
    .actions(
      webOnly
        ? [linkButton(email.buttonLink, email.buttonText, 'primary')]
        : [
            actionButton(
              ButtonAction.SUBMIT_CYCLE_REFLECTION,
              email.buttonText,
              reflection.token,
            ),
            linkButton(email.buttonLink),
          ],
    )
    .getBlocks();
  return { slack, email };
}

const editManagerReviewUrl = (reflection: IReflection) =>
  `${process.env.FLINT_WEB_URL}/cycles/${reflection.reviewCycleToken}/users/${reflection.receiverToken}/reflection/edit`;
