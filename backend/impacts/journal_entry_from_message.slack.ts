import { BaseSlackController } from '@backend/common/slack/BaseSlackController';
import { FeaturesService } from '@backend/features/features.service';
import { BlockBuilder } from '@backend/slack/blocks';
import { MessageShortcutDetails } from '@backend/slack_interactions/InteractionsHandler';
import { SlackMessageShortcut } from '@backend/slack_interactions/decorators';
import { FlintMessageShortcut } from '@backend/slack_interactions/interactions';
import { Injectable } from '@nestjs/common';
import { Feature } from '@shared/features';

import { SummarizeSlackMessage } from './slack/SummarizeSlackMessage';

@Injectable()
export class JournalEntryFromMessageSlackController extends BaseSlackController {
  constructor(
    private readonly summarizeSlackMessage: SummarizeSlackMessage,
    private readonly featuresService: FeaturesService,
  ) {
    super();
  }

  @SlackMessageShortcut(FlintMessageShortcut.CREATE_JOURNAL_ENTRY)
  async handleCreateJournalEntryInteraction({
    interaction,
    user,
    openModal,
  }: MessageShortcutDetails) {
    const journalEnabled = await this.featuresService.booleanValue(
      Feature.JOURNAL,
      user.organizationToken,
    );
    if (!journalEnabled) {
      openModal(
        new BlockBuilder()
          .modal({ title: 'Not supported', hideSubmit: true })
          .mrkdwn(
            "Flint's Journal is not enabled for your team. <https://flint.cc/how-it-works|Learn more about Journal.>",
          )
          .getModal(),
      );
      return;
    }

    const completion = await this.summarizeSlackMessage.summarize(
      interaction,
      user,
    );
    const createJournalEntryUrl = `${process.env.FLINT_WEB_URL}/journal/new?completion=${completion.token}`;
    const suggestJournalEntryUrl = `${process.env.FLINT_WEB_URL}/journal/suggest?completion=${completion.token}`;
    const isBotMessage = !!interaction.message?.bot_id;
    const botName =
      interaction.message?.bot_profile?.name ??
      interaction.message?.root?.bot_profile?.name;
    openModal({
      type: 'modal',
      callback_id: 'modal-identifier',
      title: {
        type: 'plain_text',
        text: 'Create a journal entry',
      },
      blocks: [
        {
          type: 'section',
          text: {
            type: 'plain_text',
            text: "Flint will prepare a journal entry based on the selected Slack message.\nYou'll be able to edit the contents before sharing.",
            emoji: true,
          },
        },
        isBotMessage
          ? {
              type: 'section',
              text: {
                type: 'mrkdwn',
                text: `🚨 *You've selected a message posted by ${
                  botName ?? 'a Slack application'
                }. Creating journal entries from this app may produce unexpected results. For better results, select a message posted by a coworker.*`,
              },
            }
          : null,
        {
          type: 'divider',
        },
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: '✍️ Draft a journal entry for yourself',
          },
          accessory: {
            type: 'button',
            text: {
              type: 'plain_text',
              text: 'Draft entry',
              emoji: true,
            },
            value: 'draft_journal_entry',
            url: createJournalEntryUrl,
            action_id: 'button-action',
          },
        },
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: '💡Suggest a journal entry for someone else',
          },
          accessory: {
            type: 'button',
            text: {
              type: 'plain_text',
              text: 'Suggest entry',
              emoji: true,
            },
            value: 'suggest_journal_entry',
            url: suggestJournalEntryUrl,
            action_id: 'button-action',
          },
        },
      ].filter((block) => !!block),
    });
  }
}
