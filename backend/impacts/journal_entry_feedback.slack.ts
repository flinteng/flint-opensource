import { renderModal } from '@backend/common/slack/renderModal';
import { DraftResponseService } from '@backend/feedback/draft_response.service';
import {
  ButtonActionDetails,
  ViewChangeDetails,
  ViewResponseAction,
  ViewSubmissionDetails,
} from '@backend/slack_interactions/InteractionsHandler';
import {
  SlackButtonAction,
  SlackViewStateChange,
  SlackViewSubmission,
} from '@backend/slack_interactions/decorators';
import { Task } from '@backend/tasks/task.entity';
import { TasksService } from '@backend/tasks/tasks.service';
import { Injectable } from '@nestjs/common';
import { EventSource } from '@shared/events';
import { UserFeedbackResponse } from '@shared/feedback';
import {
  QuestionToken,
  impactOpportunityQuestion,
  impactStrengthQuestion,
  isQuestionToken,
} from '@shared/questions';
import { FeedbackVisibility } from '@shared/types';
import { ModalView } from '@slack/types';

import {
  ButtonAction,
  ViewCallbackId,
} from '../slack_interactions/interactions';
import { ImpactsService } from './impacts.service';
import {
  IEntryFeedbackModalMetadata,
  renderEntryFeedbackModalBlock,
} from './slack/renderEntryFeedbackModal';
import { renderEntryFeedbackRequest } from './slack/renderEntryFeedbackRequest';
import { requestsJournalUrl } from './urls';

@Injectable()
export class JournalEntryFeedbackSlackController {
  constructor(
    private readonly draftResponseService: DraftResponseService,
    private readonly tasksService: TasksService,
    private readonly impactsService: ImpactsService,
  ) {}

  @SlackButtonAction(ButtonAction.GIVE_ENTRY_FEEDBACK_ACTION)
  async handleButtonAction({
    actionValue,
    openModal,
    updateMessage,
    modalMetadata,
  }: ButtonActionDetails) {
    if (!Task.isToken(actionValue)) {
      return;
    }
    const assignedTaskToken = actionValue;
    const task = await this.tasksService.findOne({
      where: {
        token: assignedTaskToken,
      },
      relations: ['impact', 'impact.user', 'feedbackRequests'],
    });
    if (task.completedDate) {
      await updateMessage(
        renderEntryFeedbackRequest({
          taskToken: assignedTaskToken,
          requestorName: task.impact.user.name,
          entryTitle: task.impact.title,
          entryDescription: task.impact.descriptionMarkdown,
          entryWebUrl: `${requestsJournalUrl}/${task.impact.token}`,
          alreadyComplete: true,
        }),
      );
      return;
    }
    const view = await this.renderModal(task, {
      ...modalMetadata,
      assignedTaskToken,
    });
    await openModal<IEntryFeedbackModalMetadata>(view);
  }

  private async renderModal(
    task: Task,
    metadata: IEntryFeedbackModalMetadata,
    errorMessage?: string,
  ): Promise<ModalView> {
    const initialValues: Record<QuestionToken, string> = {};
    if (!errorMessage) {
      const [draftResponses] = await this.draftResponseService.findAndCount({
        where: { entityToken: task.token },
      });
      for (const draftResponse of draftResponses) {
        initialValues[draftResponse.questionToken] = draftResponse.text;
      }
    }

    const blocks = renderEntryFeedbackModalBlock(
      task.impact.user.name,
      task.impact.title,
      initialValues,
      errorMessage,
    );
    return renderModal({
      viewCallbackId: ViewCallbackId.GIVE_ENTRY_FEEBACK_MODAL,
      title: 'Give Feedback',
      submitText: 'Submit',
      blocks,
      metadata,
    });
  }

  @SlackViewStateChange(ViewCallbackId.GIVE_ENTRY_FEEBACK_MODAL)
  async handleStateChange({
    metadata,
    change,
  }: ViewChangeDetails<IEntryFeedbackModalMetadata>) {
    const task = await this.tasksService.findOne({
      where: {
        token: metadata.assignedTaskToken,
      },
    });
    if (isQuestionToken(change.block_id)) {
      const value =
        change.type === 'plain_text_input'
          ? change.value
          : change.selected_option.value;

      if (value === null) {
        await this.draftResponseService.removeDraftResponse(
          task.token,
          change.block_id,
          task.organizationToken,
        );
        return;
      }

      await this.draftResponseService.saveDraftResponse(
        task.token,
        change.block_id,
        { text: value },
        task.organizationToken,
      );
    }
  }

  @SlackViewSubmission(ViewCallbackId.GIVE_ENTRY_FEEBACK_MODAL)
  async handleSubmission({
    user,
    state,
    metadata,
    updateMessage,
  }: ViewSubmissionDetails<IEntryFeedbackModalMetadata>): Promise<ViewResponseAction> {
    const task = await this.tasksService.findOne({
      where: {
        token: metadata.assignedTaskToken,
      },
      relations: ['impact', 'impact.user'],
    });
    if (user.token !== task.assignedToken) {
      // todo how can this happen?
      return;
    }

    const strengthQuestionResponse =
      state[impactStrengthQuestion.token].input.value;
    const strengthQuestionVisibility =
      state[`${impactStrengthQuestion.token}_visibility`].input.selected_option
        .value;
    const opportunityQuestionResponse =
      state[impactOpportunityQuestion.token].input.value;
    const opportunityQuestionVisibility =
      state[`${impactOpportunityQuestion.token}_visibility`].input
        .selected_option.value;
    const responses: UserFeedbackResponse[] = [];
    if (strengthQuestionResponse) {
      responses.push({
        questionToken: impactStrengthQuestion.token,
        text: strengthQuestionResponse,
        visibility:
          strengthQuestionVisibility ?? FeedbackVisibility.RECEIVER_MANAGER,
      });
    }
    if (opportunityQuestionResponse) {
      responses.push({
        questionToken: impactOpportunityQuestion.token,
        text: opportunityQuestionResponse,
        visibility:
          opportunityQuestionVisibility ?? FeedbackVisibility.RECEIVER_MANAGER,
      });
    }
    if (responses.length === 0) {
      return {
        response_action: 'update',
        view: await this.renderModal(
          task,
          metadata,
          'You must provide at least one response to submit',
        ),
      };
    }

    await this.impactsService.upsertImpactFeedback(
      task.impact,
      responses,
      user,
      EventSource.SLACK,
    );
    await updateMessage(
      renderEntryFeedbackRequest({
        taskToken: metadata.assignedTaskToken,
        requestorName: task.impact.user.name,
        entryTitle: task.impact.title,
        entryDescription: task.impact.descriptionMarkdown,
        entryWebUrl: `${requestsJournalUrl}/${task.impact.token}`,
        submissionReceived: true,
      }),
    );
  }
}
