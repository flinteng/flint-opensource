import { markdownToRichTextBlock } from '@backend/common/slack/markdownToRichTextBlock';
import { IModalMetadata } from '@backend/common/slack/renderModal';
import { richTextBlockToMarkdown } from '@backend/common/slack/richTextBlockToMarkdown';
import { BlockBuilder, linkButton } from '@backend/slack/blocks';
import {
  ButtonActionDetails,
  ViewSubmissionDetails,
} from '@backend/slack_interactions/InteractionsHandler';
import {
  SlackCommand,
  SlackCommandDetails,
  SlackCommandName,
} from '@backend/slack_interactions/commands/commands';
import {
  SlackButtonAction,
  SlackViewSubmission,
} from '@backend/slack_interactions/decorators';
import { UsersService } from '@backend/users/users.service';
import { Injectable } from '@nestjs/common';
import { SuggestedEntryToken } from '@shared/impacts';
import { format } from 'date-fns';
import { get } from 'lodash';
import { In, Not } from 'typeorm';

import {
  ButtonAction,
  ViewCallbackId,
} from '../slack_interactions/interactions';
import { ImpactsService } from './impacts.service';
import { viewEntryUrl } from './urls';

export interface IJournalEntryCreateModalMetadata extends IModalMetadata {
  suggestedEntryToken?: SuggestedEntryToken;
}

@Injectable()
export class JournalEntryCreateSlackController {
  constructor(
    private readonly usersService: UsersService,
    private readonly impactsService: ImpactsService,
  ) {}

  @SlackButtonAction(ButtonAction.CREATE_ENTRY)
  async handleBlockAction({
    openModal,
    actionValue: suggestedEntryToken,
  }: ButtonActionDetails<SuggestedEntryToken>) {
    await openModal<IJournalEntryCreateModalMetadata>(
      await this.renderModal(suggestedEntryToken),
      {
        suggestedEntryToken,
      },
    );
  }

  @SlackCommand(SlackCommandName.JOURNAL, {
    helpText: 'Create a new journal entry',
  })
  async handleJournalCommand({ openModal }: SlackCommandDetails) {
    await openModal<IJournalEntryCreateModalMetadata>(
      await this.renderModal(),
      {},
    );
  }

  private async renderModal(suggestedEntryToken?: SuggestedEntryToken) {
    const suggestedEntry = suggestedEntryToken
      ? await this.impactsService.getSuggestedEntry(suggestedEntryToken)
      : undefined;
    const suggestedDescription = suggestedEntry?.description
      ? markdownToRichTextBlock(suggestedEntry.description)
      : undefined;

    const suggestedCollaborators = (suggestedEntry?.collaborators ?? [])
      .map((user) => user.slackId)
      .filter((slackId) => !!slackId);
    return new BlockBuilder()
      .modal({
        viewCallbackId: ViewCallbackId.CREATE_ENTRY_MODAL,
        title: 'Create an Entry',
        submitText: 'Save Entry',
      })
      .textContext(
        'Journal entries are great for capturing work that you are proud of, or things you spent time on, or topics where you want feedback.',
      )
      .inputText({
        blockId: 'title',
        label: 'Title',
        required: true,
        initialValue: suggestedEntry?.title,
      })
      .inputDate({
        blockId: 'date',
        label: 'Date',
        required: true,
        initialDate: suggestedEntry?.date
          ? format(suggestedEntry.date, 'yyyy-MM-dd')
          : undefined,
      })
      .inputRichText({
        blockId: 'description',
        label: 'Description',
        required: true,
        initialRichText: suggestedDescription,
      })
      .selectUsers({
        blockId: 'collaborators',
        label: 'Share with others to get feedback',
        initialUsers: suggestedCollaborators,
        required: false,
      })
      .getModal();
  }

  @SlackViewSubmission(ViewCallbackId.CREATE_ENTRY_MODAL)
  async handleSubmission({
    user,
    state,
    updateMessage,
    sendMessage,
    metadata,
  }: ViewSubmissionDetails<IJournalEntryCreateModalMetadata>) {
    const title = state.title.input.value;
    const dateString = state.date.input.selected_date;
    const descriptionMarkdown = richTextBlockToMarkdown(
      state.description.input.rich_text_value,
    );
    const collaboratorSlackIds = get(
      state,
      'collaborators.input.selected_users',
    ) as string[];
    const [collaborators] = await this.usersService.findAndCount({
      where: { slackId: In(collaboratorSlackIds), token: Not(user.token) },
    });
    const entry = await this.impactsService.insert({
      userToken: user.token,
      collaboratorTokens: collaborators.map((u) => u.token),
      impactAttributes: {
        title,
        descriptionMarkdown,
        date: new Date(dateString),
        suggestedEntryToken: metadata?.suggestedEntryToken,
      },
    });

    const messageBlocks = new BlockBuilder()
      .mrkdwn(`💪 Your journal entry was created\n*${entry.title}*`)
      .actions([linkButton(viewEntryUrl(entry.token))])
      .getBlocks();
    if (metadata?.suggestedEntryToken) {
      await updateMessage(messageBlocks);
    } else {
      await sendMessage(messageBlocks, 'Your journal entry was created');
    }
  }
}
