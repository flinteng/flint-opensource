import { parseQuestionResponse } from '@backend/common/slack/parseQuestionResponse';
import { IModalMetadata } from '@backend/common/slack/renderModal';
import {
  BlockBuilder,
  actionsBlock,
  createTextWithLinkBlocks,
  linkButton,
  markdownBlock,
  textBlock,
} from '@backend/slack/blocks';
import {
  ButtonActionDetails,
  ViewSubmissionDetails,
} from '@backend/slack_interactions/InteractionsHandler';
import {
  SlackButtonAction,
  SlackViewSubmission,
} from '@backend/slack_interactions/decorators';
import {
  ButtonAction,
  ViewCallbackId,
} from '@backend/slack_interactions/interactions';
import { TasksService } from '@backend/tasks/tasks.service';
import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { QuestionType } from '@shared/QuestionType';
import { mapByToken } from '@shared/mapByToken';
import { IQuestionResponse } from '@shared/question_response';
import { QuestionToken, isQuestionToken } from '@shared/questions';
import {
  ISurveyCycle,
  ISurveyParticipant,
  SurveyCycleToken,
  SurveyType,
} from '@shared/surveys';
import { TaskToken } from '@shared/types';
import { ModalView } from '@slack/types';
import { Equal } from 'typeorm';

import { SurveyCyclesService } from './survey-cycles.service';

export interface ITakeSurveyModalMetadata extends IModalMetadata {
  assignedTaskToken: TaskToken;
}

@Injectable()
export class TakeSurveySlackController {
  private readonly logger = new Logger(TakeSurveySlackController.name);

  constructor(
    private readonly surveyCyclesService: SurveyCyclesService,
    private readonly tasksService: TasksService,
  ) {}

  @SlackButtonAction(ButtonAction.TAKE_SURVEY)
  async handleButtonAction({
    actionValue: assignedTaskToken,
    openModal,
    updateMessage,
  }: ButtonActionDetails<TaskToken>) {
    if (!assignedTaskToken) {
      throw new InternalServerErrorException();
    }

    const task = await this.tasksService.findOne({
      where: { token: Equal(assignedTaskToken) },
    });
    if (!task?.surveyCycleToken) {
      updateMessage([textBlock('Survey is no longer active.')]);
      return;
    } else if (task.completedDate) {
      await updateMessage(
        createTextWithLinkBlocks({
          text: `✅ Your survey responses have already been submitted.`,
          url: viewSurveySubmissionUrl(task.surveyCycleToken),
        }),
      );
      return;
    }

    const participantDetails =
      await this.surveyCyclesService.getParticipantDetails(
        task.surveyCycleToken,
        task.assignedToken,
      );
    if (!participantDetails) {
      throw new InternalServerErrorException();
    }

    const { surveyCycle, participant } = participantDetails;
    if (surveyCycle.endedDate || surveyCycle.type === SurveyType.CHECK_IN) {
      updateMessage([textBlock('Survey is no longer active.')]);
      return;
    }

    const modalView = await this.renderModal(surveyCycle, participant);
    openModal<ITakeSurveyModalMetadata>(modalView, {
      assignedTaskToken,
    });
  }

  private async renderModal(
    surveyCycle: ISurveyCycle,
    participant: ISurveyParticipant,
  ): Promise<ModalView> {
    const responses = participant.responses ?? [];
    const initialTexts: Record<QuestionToken, string> = {};
    const initialRatings: Record<QuestionToken, number> = {};
    for (const response of responses) {
      if (!response.questionToken) {
        continue;
      }
      if (response.text !== undefined) {
        initialTexts[response.questionToken] = response.text;
      } else if (response.rating !== undefined) {
        initialRatings[response.questionToken] = response.rating;
      }
    }

    const builder = new BlockBuilder().modal({
      viewCallbackId: ViewCallbackId.TAKE_SURVEY_MODAL,
      title: surveyCycle.name,
    });
    if (surveyCycle.anonymous) {
      builder.mrkdwn('_This survey is anonymous._');
    } else {
      builder.mrkdwn('_Your responses will be shared with your manager._');
    }
    const questionsMap = mapByToken(surveyCycle.questions);

    for (let i = 0; i < surveyCycle.sortedSections.length; i++) {
      const section = surveyCycle.sortedSections[i];
      if (isQuestionToken(section)) {
        const question = questionsMap.get(section);
        if (question) {
          builder.question({
            question,
            initialText: initialTexts[section],
            initialRating: initialRatings[section],
          });
        }
      }
    }

    return builder.getModal();
  }

  @SlackViewSubmission(ViewCallbackId.TAKE_SURVEY_MODAL)
  async handleSubmission({
    state,
    metadata: { assignedTaskToken },
    updateMessage,
  }: ViewSubmissionDetails<ITakeSurveyModalMetadata>) {
    this.logger.log(`handleSubmission(${assignedTaskToken})`);
    const task = await this.tasksService.findOne({
      where: { token: Equal(assignedTaskToken) },
    });
    if (!task?.surveyCycleToken) {
      this.logger.log(`No survey task found`);
      throw new InternalServerErrorException();
    }

    const participantDetails =
      await this.surveyCyclesService.getParticipantDetails(
        task.surveyCycleToken,
        task.assignedToken,
      );
    if (!participantDetails) {
      this.logger.log(`Missing survey participant details`);
      throw new InternalServerErrorException();
    }

    const { surveyCycle, participant } = participantDetails;
    const responses: Array<Partial<IQuestionResponse>> = [];
    for (const question of surveyCycle.questions) {
      this.logger.log(`Parsing response for ${question.token}`);
      if (
        question.type === QuestionType.RATING ||
        question.type === QuestionType.MULTIPLE_CHOICE
      ) {
        const response = parseQuestionResponse(state, question);
        if (response.rating) {
          responses.push({
            ...response,
            surveyParticipant: participant,
          });
        }
      } else if (question.type === QuestionType.OPEN_ENDED) {
        const response = parseQuestionResponse(state, question);
        if (response.text) {
          responses.push({
            ...response,
            surveyParticipant: participant,
          });
        }
      }
    }

    if (responses.length === 0) {
      this.logger.log(`No question responses found`);
      return {
        response_action: 'errors',
        errors: surveyCycle.questions.reduce((errors, question) => {
          errors[question.token] = 'At least one response is required';
          return errors;
        }, {}),
      };
    }

    this.logger.log(`Submitting question responses`);
    await this.surveyCyclesService.submitResponses(
      surveyCycle.token,
      task.assignedToken,
      responses,
      true,
    );

    this.logger.log(`Updating original message`);
    await updateMessage([
      markdownBlock('🙏Thank you! Your responses were received.'),
      actionsBlock([
        linkButton(viewSurveySubmissionUrl(task.surveyCycleToken)),
      ]),
    ]);
  }
}

const takeSurveyUrl = (surveyCycleToken: SurveyCycleToken) =>
  `${process.env.FLINT_WEB_URL}/surveys/${surveyCycleToken}`;
const viewSurveySubmissionUrl = (surveyCycleToken: SurveyCycleToken) =>
  `${takeSurveyUrl(surveyCycleToken)}/view`;
