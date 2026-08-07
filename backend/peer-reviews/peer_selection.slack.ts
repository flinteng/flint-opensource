import { textBlock } from '@backend/slack/blocks';
import {
  ButtonActionDetails,
  ViewResponseAction,
  ViewSubmissionDetails,
} from '@backend/slack_interactions/InteractionsHandler';
import {
  SlackButtonAction,
  SlackViewSubmission,
} from '@backend/slack_interactions/decorators';
import { UsersService } from '@backend/users/users.service';
import { Injectable } from '@nestjs/common';
import { PeerReviewToken } from '@shared/review-cycles';
import { In, Not } from 'typeorm';

import {
  ButtonAction,
  ViewCallbackId,
} from '../slack_interactions/interactions';
import { ISelectPeersModalMetadata, renderSelectPeersModal } from './modals';
import { PeerReviewsService } from './peer-reviews.service';

@Injectable()
export class PeerSelectionSlackController {
  constructor(
    private readonly usersService: UsersService,
    private readonly peerReviewsService: PeerReviewsService,
  ) {}

  @SlackButtonAction(ButtonAction.SELECT_PEERS)
  async handleButtonAction({
    actionValue: peerReviewToken,
    openModal,
    updateMessage,
  }: ButtonActionDetails<PeerReviewToken>) {
    const peerReview = await this.peerReviewsService.findOne({
      where: { token: peerReviewToken },
      relations: {
        selectedPeers: true,
        reviewCycle: true,
      },
    });
    if (!peerReview) {
      updateMessage([textBlock('This request is no longer active.')]);
      return;
    }

    if (peerReview?.selectedPeers?.length > 0) {
      await updateMessage([
        textBlock('✅ Your selected peers have already been submitted.'),
      ]);
      return;
    }

    const view = renderSelectPeersModal(
      peerReview.reviewCycle?.peerReviewMaxPeersPerParticipant ?? 0,
    );
    await openModal<ISelectPeersModalMetadata>(view, { peerReviewToken });
  }

  @SlackViewSubmission(ViewCallbackId.SELECT_PEERS_MODAL)
  async handleSubmission({
    user,
    state,
    metadata: { peerReviewToken },
    updateMessage,
  }: ViewSubmissionDetails<ISelectPeersModalMetadata>): Promise<ViewResponseAction> {
    const slackIds: string[] = state.peers.input.selected_users;
    if (slackIds.includes(user.slackId)) {
      return {
        response_action: 'errors',
        errors: { peers: 'You can not select yourself for feedback.' },
      };
    }
    const [peersSelected] = await this.usersService.findAndCount({
      where: { slackId: In(slackIds), token: Not(user.token) },
    });
    if (peersSelected.length !== slackIds.length) {
      return {
        response_action: 'errors',
        errors: { peers: 'You must only select slack users.' },
      };
    }

    try {
      await this.peerReviewsService.selectPeers(
        peerReviewToken as any,
        peersSelected,
        user,
      );
    } catch (error) {
      return {
        response_action: 'errors',
        errors: { peers: error.response.displayMessage },
      };
    }

    await updateMessage([
      textBlock('🙌 Thanks! Your selected peers have been submitted.'),
    ]);
  }
}
