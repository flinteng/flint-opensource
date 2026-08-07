import { GithubService } from '@backend/github/github.service';
import { BlockBuilder, ICheckboxOption } from '@backend/slack/blocks';
import {
  ButtonActionDetails,
  ViewSubmissionDetails,
} from '@backend/slack_interactions/InteractionsHandler';
import {
  SlackButtonAction,
  SlackViewSubmission,
} from '@backend/slack_interactions/decorators';
import { Injectable } from '@nestjs/common';
import { GithubPullToken, parsePullUrl } from '@shared/github';
import { IUser } from '@shared/types';
import pluralize from 'pluralize';

import {
  ButtonAction,
  ViewCallbackId,
} from '../../slack_interactions/interactions';
import { PullRequestSuggestedEntry } from './PullRequestSuggestedEntry';

@Injectable()
export class SelectPullRequestsSlackController {
  constructor(
    private readonly pullRequestsSuggestedEntry: PullRequestSuggestedEntry,
    private readonly githubService: GithubService,
  ) {}

  @SlackButtonAction(ButtonAction.SELECT_PULL_REQUESTS)
  async handleBlockAction({ openModal, user }: ButtonActionDetails) {
    await openModal(await this.renderModal(user));
  }

  private async renderModal(user: IUser) {
    if (!user.githubLogin) {
      throw new Error('Missing github login');
    }

    const pulls = await this.githubService.find({
      where: {
        userLogin: user.githubLogin,
      },
      take: 10,
      order: {
        mergedDate: 'DESC',
      },
    });
    const checkboxOptions: ICheckboxOption[] = pulls.map((pull) => {
      const { repo, number } = parsePullUrl(pull.url);
      return {
        label: `${pull.title} (${repo}#${number})`,
        value: pull.token,
      };
    });
    const builder = new BlockBuilder()
      .modal({
        title: 'Select Pull Requests',
        viewCallbackId: ViewCallbackId.SELECT_PULL_REQUESTS_MODAL,
        hideSubmit: checkboxOptions.length === 0,
      })
      .textContext(
        `Select one or more pull requests. Flint will generate a Journal entry for you and send you a notification when it's ready. You'll be able to review and modify it before submitting.`,
      );

    if (checkboxOptions.length > 0) {
      builder.checkboxes('pull_requests', 'value', checkboxOptions);
    } else {
      builder.textContext('🚨 No pull requests found');
    }

    return builder.getModal();
  }

  @SlackViewSubmission(ViewCallbackId.SELECT_PULL_REQUESTS_MODAL)
  async handleSubmission({ user, state, sendMessage }: ViewSubmissionDetails) {
    const pullTokens: GithubPullToken[] =
      state.pull_requests.value.selected_options.map(
        (selected) => selected.value,
      );
    const text = `🤖 Generating your Journal entry from ${
      pullTokens.length
    } pull ${pluralize('request', pullTokens.length)}. Hang tight.`;
    const { ts: loadingMessageTimestamp, channel } = await sendMessage(
      new BlockBuilder().mrkdwn(text).getBlocks(),
      text,
    );

    await this.pullRequestsSuggestedEntry.create(
      pullTokens,
      user,
      true,
      loadingMessageTimestamp,
      channel,
    );
  }
}
