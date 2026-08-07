import { IEmailTemplateParams } from '@backend/email/email.service';
import { actionButton, markdownBlock, textBlock } from '@backend/slack/blocks';
import { ButtonAction } from '@backend/slack_interactions/interactions';
import { IUserNotificationContent } from '@backend/user-notifications/user-notifications.service';
import { formatLongDate } from '@shared/formatLongDate';
import { PeerReviewToken, ReviewCycleToken } from '@shared/review-cycles';
import { KnownBlock } from '@slack/types';

export const renderPeerFeedbackCycleCreated = (
  peerReviewToken: PeerReviewToken,
  reviewCycleToken: ReviewCycleToken,
  peerSelectionEndDate?: Date,
): IUserNotificationContent => {
  const dateMessage = peerSelectionEndDate
    ? ` Make your selections by ${formatLongDate(peerSelectionEndDate)}.`
    : ``;
  const message = `Select peers to provide you feedback in this cycle.${dateMessage}`;
  const slack: KnownBlock[] = [
    textBlock(message),
    {
      type: 'actions',
      elements: [
        actionButton(
          ButtonAction.SELECT_PEERS,
          'Select Peers',
          peerReviewToken,
        ),
      ],
    },
  ];
  const email: IEmailTemplateParams = {
    subject: 'Select peers to provide you feedback in this cycle',
    message,
    title: 'Peer Feedback',
    buttonText: 'Select Peers',
    buttonLink: `${process.env.FLINT_WEB_URL}/cycles/${reviewCycleToken}`,
  };
  return { slack, email };
};

export const renderPeerSelectionReminder = (
  peerReviewToken: PeerReviewToken,
  reviewCycleToken: ReviewCycleToken,
): IUserNotificationContent => {
  const message = `Remember to select peers by the end of the day.`;
  const slack: KnownBlock[] = [
    textBlock(message),
    {
      type: 'actions',
      elements: [
        actionButton(
          ButtonAction.SELECT_PEERS,
          'Select Peers',
          peerReviewToken,
        ),
      ],
    },
  ];
  const email: IEmailTemplateParams = {
    subject: 'Remember to select peers',
    message,
    title: 'Peer Feedback',
    buttonText: 'Select Peers',
    buttonLink: `${process.env.FLINT_WEB_URL}/cycles/${reviewCycleToken}`,
  };
  return { slack, email };
};

export const renderReportsPeersSelected = (
  reportName: string,
  peerReviewToken: PeerReviewToken,
  reviewCycleToken: ReviewCycleToken,
  peerSelectionEndDate?: Date,
): IUserNotificationContent => {
  const dateMessage = peerSelectionEndDate
    ? ` Review and approve by ${formatLongDate(peerSelectionEndDate)}.`
    : ``;

  const message = `${reportName} has selected peers for this review cycle.${dateMessage}`;
  const buttonText = 'Review and Approve Peers';
  const slack: KnownBlock[] = [
    markdownBlock(message),
    {
      type: 'actions',
      elements: [
        actionButton(ButtonAction.APPROVE_PEERS, buttonText, peerReviewToken),
      ],
    },
  ];
  const email: IEmailTemplateParams = {
    subject: `${reportName} has selected peers for this review cycle`,
    message,
    title: 'Peer Feedback',
    buttonText,
    buttonLink: `${process.env.FLINT_WEB_URL}/cycles/${reviewCycleToken}`,
  };
  return { slack, email };
};

export const renderReportsPeersSelectedReminder = (
  reportName: string,
  peerReviewToken: PeerReviewToken,
  reviewCycleToken: ReviewCycleToken,
): IUserNotificationContent => {
  const message = `Remember to review and approve peers for ${reportName} by the end of the day.`;
  const buttonText = 'Review and Approve Peers';
  const slack: KnownBlock[] = [
    markdownBlock(message),
    {
      type: 'actions',
      elements: [
        actionButton(ButtonAction.APPROVE_PEERS, buttonText, peerReviewToken),
      ],
    },
  ];
  const email: IEmailTemplateParams = {
    subject: `Remember to review and approve peers for ${reportName}`,
    message,
    title: 'Peer Feedback',
    buttonText,
    buttonLink: `${process.env.FLINT_WEB_URL}/cycles/${reviewCycleToken}`,
  };
  return { slack, email };
};
