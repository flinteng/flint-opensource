import { parseInputQuestion } from '@backend/common/slack/parseInputQuestion';
import { parseRatingQuestion } from '@backend/common/slack/parseRatingQuestion';
import { IResponseLike } from '@backend/common/slack/renderQuestion';
import { DraftResponseService } from '@backend/feedback/draft_response.service';
import { FeedbackRequestService } from '@backend/feedback/feedback_request.service';
import {
  IGiveFeedbackModalMetadata,
  renderGiveFeedbackModal,
  renderGiveTemplateFeedbackModal,
} from '@backend/feedback/slack/modals';
import { QuestionSetsService } from '@backend/question_sets/question_sets.service';
import {
  actionButton,
  actionsBlock,
  createTextWithLinkBlocks,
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
import { Task } from '@backend/tasks/task.entity';
import { TasksService } from '@backend/tasks/tasks.service';
import { UsersService } from '@backend/users/users.service';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { QuestionType } from '@shared/QuestionType';
import { EventSource } from '@shared/events';
import { UserFeedbackResponse } from '@shared/feedback';
import { QuestionToken, isRatingQuestion } from '@shared/questions';
import { ShareMode } from '@shared/review-cycles';
import {
  FeedbackType,
  FeedbackVisibility,
  IDraftResponse,
  TaskToken,
} from '@shared/types';
import { KnownBlock, ModalView } from '@slack/types';
import { pick } from 'lodash';

@Injectable()
export class FeedbackRequestSlackController {
  constructor(
    private readonly usersService: UsersService,
    private readonly tasksService: TasksService,
    private readonly feedbackRequestService: FeedbackRequestService,
    private readonly draftResponseService: DraftResponseService,
    private readonly configService: ConfigService,
    private readonly questionSetsService: QuestionSetsService,
  ) {}

  @SlackButtonAction(ButtonAction.DECLINE_FEEDBACK_REQUEST)
  async handleDecline({
    actionValue: assignedTaskToken,
    updateMessage,
  }: ButtonActionDetails<TaskToken>) {
    const task = await this.tasksService.get(assignedTaskToken);
    if (!task) {
      updateMessage([textBlock('Feedback request is no longer active.')]);
      return;
    }
    const feedbackRequest = task.feedbackRequests[0];

    const receiver = await this.usersService.getOrganizationUser(
      feedbackRequest.receiverToken,
      feedbackRequest.organizationToken,
    );
    if (!receiver) {
      updateMessage([textBlock('Feedback request is no longer active.')]);
      return;
    }

    if (task.completedDate) {
      await updateMessage(
        createTextWithLinkBlocks({
          text: `✅ Your feedback about ${receiver.name} has already been submitted.`,
          url: this.viewGivenFeedback(assignedTaskToken),
        }),
      );
      return;
    }

    const text = task.declinedDate
      ? `You have already declined to give ${receiver.name} feedback. You can still submit feedback later.`
      : `You have declined to give ${receiver.name} feedback. You can still submit feedback later.`;

    if (!task.declinedDate) {
      await this.tasksService.decline(task.token);
    }

    await updateMessage([
      textBlock(text),
      actionsBlock([
        actionButton(
          ButtonAction.GIVE_FEEDBACK_ACTION,
          'Give Feedback',
          task.token,
        ),
      ]),
    ]);
  }

  @SlackButtonAction(ButtonAction.GIVE_FEEDBACK_ACTION)
  async handleButtonAction({
    actionValue: assignedTaskToken,
    openModal,
    updateMessage,
  }: ButtonActionDetails<TaskToken>) {
    const task = await this.tasksService.get(assignedTaskToken);
    if (!task) {
      updateMessage([textBlock('Feedback request is no longer active.')]);
      return;
    }
    const feedbackRequest = task.feedbackRequests[0];
    if (task.completedDate) {
      const receiver = await this.usersService.getByToken(
        feedbackRequest.receiverToken,
      );
      await updateMessage(
        createTextWithLinkBlocks({
          text: `✅ Your feedback about ${receiver.name} has already been submitted.`,
          url: this.viewGivenFeedback(assignedTaskToken),
        }),
      );
      return;
    }

    const view = await this.renderModal(task);
    openModal<IGiveFeedbackModalMetadata>(view, { assignedTaskToken });
  }

  private async renderModal(task: Task): Promise<ModalView> {
    const {
      token: feedbackRequestToken,
      receiverToken,
      text,
      questionSetToken,
      context,
      type,
    } = task.feedbackRequests[0];
    const receiver = await this.usersService.getByToken(receiverToken);
    const [draftResponses] = await this.draftResponseService.findAndCount({
      where: { entityToken: feedbackRequestToken },
    });
    const initialValues: Record<
      QuestionToken,
      Pick<IDraftResponse, 'text' | 'rating'>
    > = {};
    for (const draftResponse of draftResponses) {
      initialValues[draftResponse.questionToken] = pick(draftResponse, [
        'text',
        'rating',
      ]);
    }
    const questions = questionSetToken
      ? await this.questionSetsService.getSortedQuestions(questionSetToken)
      : undefined;
    const view = questions
      ? renderGiveTemplateFeedbackModal({
          receiverName: receiver.name,
          questions,
          initialValues,
          context,
          instructions:
            type === FeedbackType.UPWARD ||
            task.reviewCycle?.peerReviewShareMode === ShareMode.NOT_SHARED
              ? `Provide feedback about ${receiver.name}. Responses will not be directly shared with ${receiver.name}, but will be visible to their manager.`
              : `Provide feedback about ${receiver.name}. All responses will be visible to both ${receiver.name} and their manager.`,
        })
      : renderGiveFeedbackModal(receiver.name, text);
    return view;
  }

  @SlackViewStateChange(ViewCallbackId.GIVE_FEEBACK_MODAL)
  async handleStateChange({
    user,
    metadata,
    change,
  }: ViewChangeDetails<IGiveFeedbackModalMetadata>) {
    const task = await this.tasksService.get(metadata.assignedTaskToken);
    if (
      user.token !== task?.assignedToken ||
      !(task?.feedbackRequests?.length > 0)
    ) {
      // todo how can this happen?
      return;
    }

    const { token: feedbackRequestToken, questionSetToken } =
      task.feedbackRequests[0];
    if (!questionSetToken) {
      // do nothing for non-template feedback requests
      return;
    }

    const questionToken: QuestionToken = change.block_id as any;
    const questionSet = await this.questionSetsService.getByToken(
      questionSetToken,
    );
    const question = questionSet.questions.find(
      (q) => q.token === questionToken,
    );

    const response: IResponseLike = {};
    if (isRatingQuestion(question)) {
      response.rating =
        change.type !== 'plain_text_input'
          ? parseInt(change.selected_option?.value)
          : undefined;
    } else {
      response.text =
        change.type === 'plain_text_input'
          ? change.value
          : change.selected_option.value;
    }

    await this.draftResponseService.saveDraftResponse(
      feedbackRequestToken,
      questionToken,
      response,
      task.organizationToken,
    );
  }

  @SlackViewSubmission(ViewCallbackId.GIVE_FEEBACK_MODAL)
  async handleSubmission({
    user,
    state,
    metadata: { assignedTaskToken },
    updateMessage,
  }: ViewSubmissionDetails<IGiveFeedbackModalMetadata>) {
    const task = await this.tasksService.get(assignedTaskToken);
    if (user.token !== task.assignedToken) {
      // todo how can this happen?
      return;
    }

    const feedbackRequest = task?.feedbackRequests?.[0];
    const {
      token: feedbackRequestToken,
      questionToken,
      questionSetToken,
    } = feedbackRequest;

    const responses: UserFeedbackResponse[] = [];
    if (questionSetToken) {
      const sortedQuestions = await this.questionSetsService.getSortedQuestions(
        questionSetToken,
      );
      for (const question of sortedQuestions) {
        if (
          question.type === QuestionType.RATING ||
          question.type === QuestionType.MULTIPLE_CHOICE
        ) {
          const rating = parseRatingQuestion(state, question.token);
          if (rating) {
            responses.push({
              rating,
              questionToken: question.token,
              visibility: feedbackRequest.visibility,
            });
          }
        } else if (question.type === QuestionType.OPEN_ENDED) {
          const text = parseInputQuestion(state, question.token);
          if (text) {
            responses.push({
              text,
              questionToken: question.token,
              visibility: feedbackRequest.visibility,
            });
          }
        }
      }

      const hasNoResponses =
        responses.length === 0 ||
        responses.every((r) => !r.text?.trim() && !r.rating);

      if (hasNoResponses) {
        return {
          response_action: 'errors',
          errors: sortedQuestions.reduce((errors, question) => {
            errors[question.token] = 'At least one response is required';
            return errors;
          }, {}),
        };
      }
    } else {
      const visibility = state.visibility.input.selected_option.value;
      const feedbackText = state.feedback.input.value;
      responses.push({
        questionToken,
        text: feedbackText,
        visibility:
          visibility ??
          feedbackRequest.visibility ??
          FeedbackVisibility.RECEIVER_MANAGER,
      });
    }
    await this.feedbackRequestService.giveRequestedFeedback(
      user,
      feedbackRequestToken,
      responses,
      EventSource.SLACK,
    );
    await updateMessage([
      markdownBlock('🙏 Thank you! Your feedback was submitted.'),
      this.createViewGivenFeedbackActionBlock(task.token),
    ]);
  }

  private createViewGivenFeedbackActionBlock(taskToken: TaskToken): KnownBlock {
    return {
      type: 'actions',
      elements: [
        {
          type: 'button',
          text: {
            type: 'plain_text',
            emoji: true,
            text: 'View in Flint',
          },
          url: this.viewGivenFeedback(taskToken),
        },
      ],
    };
  }

  private get flintWebUrl(): string {
    return this.configService.get<string>('FLINT_WEB_URL');
  }

  viewGivenFeedback(taskToken: TaskToken): string {
    return `${this.flintWebUrl}/requests/given/${taskToken}`;
  }
}
