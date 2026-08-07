import { BaseSlackController } from '@backend/common/slack/BaseSlackController';
import { BlockBuilder, markdownBlock } from '@backend/slack/blocks';
import { SlackNotificationsService } from '@backend/slack/notifications/slack_notifications.service';
import {
  ButtonActionDetails,
  ViewSubmissionDetails,
  errorResponse,
} from '@backend/slack_interactions/InteractionsHandler';
import {
  SlackButtonAction,
  SlackViewSubmission,
} from '@backend/slack_interactions/decorators';
import { UsersService } from '@backend/users/users.service';
import { Injectable, Logger } from '@nestjs/common';
import { SuggestedEntryToken } from '@shared/impacts';
import { NotificationType } from '@shared/notitifications';
import { IUser, UserToken } from '@shared/types';
import { In, Not } from 'typeorm';

import {
  ButtonAction,
  ViewCallbackId,
} from '../slack_interactions/interactions';
import { suggestEntryButton, suggestInFlintButton } from './blocks';
import { ImpactsService } from './impacts.service';

interface ModalInputState {
  recipient: string;
  title: string;
  description?: string;
  collaborators?: string[];
}

@Injectable()
export class SuggestEntrySlackController extends BaseSlackController<ModalInputState> {
  private readonly logger = new Logger(SuggestEntrySlackController.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly impactsService: ImpactsService,
    private readonly slackNotificationsService: SlackNotificationsService,
  ) {
    super();
  }

  sendNotification(user: IUser) {
    const suggestEntryNotification = new BlockBuilder()
      .mrkdwn(
        'Has someone else completed some work, or accomplished something meaningful? Send them a suggestion of a Journal entry to log.',
      )
      .actions([suggestEntryButton, suggestInFlintButton]);
    return this.slackNotificationsService.sendNotification(
      user,
      suggestEntryNotification.getBlocks(),
      NotificationType.SUGGEST_ENTRY,
    );
  }

  @SlackButtonAction(ButtonAction.SUGGEST_ENTRY)
  async handleBlockAction({
    openModal,
  }: ButtonActionDetails<SuggestedEntryToken>) {
    await openModal(await this.renderModal());
  }

  private async renderModal() {
    return this.modal({
      viewCallbackId: ViewCallbackId.SUGGEST_ENTRY_MODAL,
      title: 'Suggest an Entry',
    })
      .selectUser({
        blockId: 'recipient',
        label: 'Who would you like to send your suggestion to?',
        required: true,
      })
      .inputText({
        blockId: 'title',
        label: 'Suggest a title',
        required: true,
      })
      .inputRichText({
        blockId: 'description',
        label: 'Optionally, suggest a description',
        required: false,
      })
      .selectUsers({
        blockId: 'collaborators',
        label: 'Optionally, suggest who to share this entry with',
        required: false,
      })
      .getModal();
  }

  @SlackViewSubmission(ViewCallbackId.SUGGEST_ENTRY_MODAL)
  async handleSubmission({ user, state, sendMessage }: ViewSubmissionDetails) {
    const { collaborators, description, recipient, title } =
      this.stateValues(state);
    const recipientUser = await this.usersService.getBySlackId(
      user.organizationToken,
      recipient,
    );
    if (!recipientUser) {
      this.logger.error(`Invalid recipient slack id: ${recipient}`);
      return errorResponse({
        recipient: 'Please select an active Flint user',
      });
    } else if (recipientUser.token === user.token) {
      return errorResponse({
        recipient: 'Please select someone other than yourself',
      });
    }

    let collaboratorTokens: UserToken[] = [];
    if (collaborators) {
      const [collaboratorUsers] = await this.usersService.findAndCount({
        where: { slackId: In(collaborators), token: Not(user.token) },
      });
      collaboratorTokens = collaboratorUsers.map((u) => u.token);
    }

    const suggestion = await this.impactsService.insertUserSuggestedEntry(
      recipientUser.token,
      user.token,
      collaboratorTokens,
      {
        title,
        description,
      },
    );
    await sendMessage(
      [
        markdownBlock(
          `🙏 Your journal entry suggestion for ${recipientUser.name} was sent\n*${suggestion.title}*`,
        ),
      ],
      `Your journal entry suggestion for ${recipientUser.name} was sent`,
    );
  }
}
