import { textBlock } from '@backend/slack/blocks';
import {
  ButtonActionDetails,
  ViewSubmissionDetails,
} from '@backend/slack_interactions/InteractionsHandler';
import {
  SlackButtonAction,
  SlackViewSubmission,
} from '@backend/slack_interactions/decorators';
import { UsersService } from '@backend/users/users.service';
import { Injectable } from '@nestjs/common';
import { PeerReviewToken } from '@shared/review-cycles';
import { In } from 'typeorm';

import {
  ButtonAction,
  ViewCallbackId,
} from '../slack_interactions/interactions';
import { ISelectPeersModalMetadata, renderApprovePeersModal } from './modals';
import { PeerReviewsService } from './peer-reviews.service';

@Injectable()
export class PeerApprovalSlackController {
  constructor(
    private readonly usersService: UsersService,
    private readonly peerReviewsService: PeerReviewsService,
  ) {}

  @SlackButtonAction(ButtonAction.APPROVE_PEERS)
  async handleButtonAction({
    actionValue: peerReviewToken,
    openModal,
    updateMessage,
  }: ButtonActionDetails<PeerReviewToken>) {
    const peerReview = await this.peerReviewsService.findOne({
      where: { token: peerReviewToken },
      relations: {
        user: true,
        approvedPeers: true,
        selectedPeers: true,
      },
    });
    if (!peerReview) {
      updateMessage([textBlock('This request is no longer active.')]);
      return;
    }
    if (peerReview?.approvedPeers?.length > 0) {
      updateMessage([
        textBlock(
          `✅ Peers for ${peerReview.user.name} have already been approved.`,
        ),
      ]);
      return;
    }

    const initialPeers =
      peerReview.approvedPeers?.length > 0
        ? peerReview.approvedPeers
        : peerReview.selectedPeers;
    const view = renderApprovePeersModal(peerReview.user.name, initialPeers);
    await openModal<ISelectPeersModalMetadata>(view, { peerReviewToken });
  }

  @SlackViewSubmission(ViewCallbackId.APPROVE_PEERS_MODAL)
  async handleSubmission({
    user,
    state,
    metadata: { peerReviewToken },
    updateMessage,
  }: ViewSubmissionDetails<ISelectPeersModalMetadata>) {
    const slackIds = state.peers.input.selected_users;
    const [peersApproved] = await this.usersService.findAndCount({
      where: { slackId: In(slackIds) },
    });
    const peerReview = await this.peerReviewsService.approvePeers(
      peerReviewToken,
      peersApproved,
      user,
    );
    await updateMessage([
      textBlock(`✅ Peers for ${peerReview.user.name} are now approved.`),
    ]);
  }
}
