import { IModalMetadata, renderModal } from '@backend/common/slack/renderModal';
import { ViewCallbackId } from '@backend/slack_interactions/interactions';
import { PeerReviewToken } from '@shared/review-cycles';
import { IUser } from '@shared/types';
import { ModalView } from '@slack/web-api';

export interface ISelectPeersModalMetadata extends IModalMetadata {
  peerReviewToken: PeerReviewToken;
}

export function renderSelectPeersModal(
  maxPeersPerParticipant: number,
): ModalView {
  const title =
    `Select Peers` +
    (maxPeersPerParticipant > 0 ? ` (${maxPeersPerParticipant} max)` : ``);
  const instructions =
    maxPeersPerParticipant > 0
      ? `Select peers to give you feedback. Choose people who are familiar with your work.`
      : 'Select 2-3 peers tp give you feedback. Choose people who are familiar with your work.';
  return renderModal({
    title,
    submitText: 'Submit',
    viewCallbackId: ViewCallbackId.SELECT_PEERS_MODAL,
    blocks: [
      {
        block_id: 'peers',
        type: 'input',
        element: {
          action_id: 'input',
          type: 'multi_users_select',
          placeholder: {
            type: 'plain_text',
            text: 'Select peers',
            emoji: true,
          },
        },
        hint: {
          type: 'plain_text',
          text: 'Your manager will review and may update your selections.',
        },
        label: {
          type: 'plain_text',
          text: instructions,
          emoji: true,
        },
      },
    ],
  });
}

export function renderApprovePeersModal(
  reportName: string,
  initialPeers: IUser[],
): ModalView {
  const initialUsers = initialPeers
    .map((user) => user.slackId)
    .filter((slackId) => !!slackId);
  return renderModal({
    viewCallbackId: ViewCallbackId.APPROVE_PEERS_MODAL,
    title: 'Approve Selected Peers',
    submitText: 'Approve',
    blocks: [
      {
        block_id: 'peers',
        type: 'input',
        element: {
          action_id: 'input',
          type: 'multi_users_select',
          placeholder: {
            type: 'plain_text',
            text: 'Select peers',
            emoji: true,
          },
          initial_users: initialUsers,
        },
        label: {
          type: 'plain_text',
          text: `Review, adjust, and approve who ${reportName} selected for feedback in this cycle.`,
          emoji: true,
        },
      },
    ],
  });
}
