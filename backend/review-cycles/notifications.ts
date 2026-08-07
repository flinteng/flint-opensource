import { IEmailTemplateParams } from '@backend/email/email.service';
import {
  actionButton,
  actionsBlock,
  createTextWithLinkBlocks,
  linkButton,
  textBlock,
  textElement,
} from '@backend/slack/blocks';
import { ButtonAction } from '@backend/slack_interactions/interactions';
import { IUserNotificationContent } from '@backend/user-notifications/user-notifications.service';
import { formatLongDate } from '@shared/formatLongDate';
import { productDetails } from '@shared/reflections';
import { IReviewCycle } from '@shared/review-cycles';
import { IUser } from '@shared/types';
import { KnownBlock } from '@slack/types';
import { compareAsc } from 'date-fns';
import Mustache from 'mustache';

import { releasedContent } from './releasedContent';
import { ShareReviewButtonValue } from './share_review.slack';
import { summarizeReviewCycleSchedule } from './summarizeReviewCycleSchedule';

export const renderReviewsShared = (
  { token, name, managerReviewProductName }: IReviewCycle,
  released: {
    managerReviewReleased: boolean;
    feedbackReleased: boolean;
  },
): IUserNotificationContent => {
  const { content, count } = releasedContent({
    ...released,
    managerReviewProductName,
  });
  const preposition = count > 1 ? 'are' : 'is';

  const email: IEmailTemplateParams = {
    subject: `Your ${content} for ${name} ${preposition} now available`,
    message: `Your ${content} for ${name} ${preposition} now available.`,
    buttonText: 'View in Flint',
    buttonLink: `${process.env.FLINT_WEB_URL}/cycles/${token}`,
  };
  const slack = createTextWithLinkBlocks({
    text: email.message,
    url: email.buttonLink,
  });
  return { slack, email };
};

export const renderShareReminder = (
  participant: IUser,
  reviewCycle: IReviewCycle,
): IUserNotificationContent => {
  const {
    token,
    peerReviewCycleEnabled,
    managerReviewProductName,
    managerReflectionCycleEnabled,
  } = reviewCycle;

  const reviewStr = productDetails(managerReviewProductName).lowerCase;

  const content = [
    managerReflectionCycleEnabled ? `your ${reviewStr}` : null,
    peerReviewCycleEnabled ? 'peer feedback' : null,
  ]
    .filter((c) => !!c)
    .join(' and ');

  const dueDate = formatLongDate(shareBy(reviewCycle));
  const buttonValue: ShareReviewButtonValue = {
    reviewCycleToken: token,
    participantToken: participant.token,
  };
  const email: IEmailTemplateParams = {
    subject: `Remember to share ${content} with ${participant.name}`,
    message: `Share your ${content} with ${participant.name} by ${dueDate}.`,
    buttonText: 'Share now',
    buttonLink: `${process.env.FLINT_WEB_URL}/cycles/${token}`,
  };
  const slack = [
    textBlock(email.message),
    actionsBlock([
      renderShareButton(
        buttonValue,
        `Are you sure you want to share ${content} with ${participant.name}?`,
      ),
      linkButton(email.buttonLink),
    ]),
  ];

  return { slack, email };
};

const shareBy = ({
  sharedByDate,
  managerReflectionCycleEnabled,
  managerReviewEndDate,
  peerReviewCycleEnabled,
  peerFeedbackEndDate,
}: IReviewCycle): Date | string => {
  if (sharedByDate) {
    return sharedByDate;
  }
  if (managerReflectionCycleEnabled && peerReviewCycleEnabled) {
    const cmp = compareAsc(managerReviewEndDate, peerFeedbackEndDate);
    if (cmp >= 0) {
      return managerReviewEndDate;
    } else {
      return peerFeedbackEndDate;
    }
  } else if (managerReflectionCycleEnabled) {
    return managerReviewEndDate;
  } else if (peerReviewCycleEnabled) {
    return peerFeedbackEndDate;
  }
  throw new Error(
    'review has no shareable component, cannot send share reminders',
  );
};

export const renderShareButton = (
  buttonValue: ShareReviewButtonValue,
  confirmationText: string,
) =>
  actionButton(
    ButtonAction.SHARE_REVIEWS,
    'Share now',
    JSON.stringify(buttonValue),
    'primary',
    {
      title: textElement('Share'),
      text: textElement(confirmationText),
      confirm: textElement('Share'),
    },
  );

export const renderReviewCycleStarted = (
  reviewCycle: IReviewCycle,
  suppressPeerSelection: boolean,
): IUserNotificationContent => {
  const {
    reviewCycleRange,
    peerReviewRange,
    peerSelectionRange,
    peerFeedbackRange,
    upwardFeedbackRange,
    selfReviewRange,
    managerReviewRange,
    sharedBy,
  } = summarizeReviewCycleSchedule(reviewCycle, suppressPeerSelection);

  const selfReviewProductName = productDetails(
    reviewCycle.selfReflectionProductName,
  ).titleCase;
  const managerReviewProductName = productDetails(
    reviewCycle.managerReviewProductName,
  ).titleCase;

  const rangeText = reviewCycleRange
    ? ` This cycle will run ${reviewCycleRange}.`
    : ``;
  const introText = `It's time to kick off the ${reviewCycle.name}.${rangeText}`;
  const buttonLink = `${process.env.FLINT_WEB_URL}/cycles/${reviewCycle.token}`;
  const includePeer =
    reviewCycle.peerReviewCycleEnabled &&
    reviewCycle.peerReviewInIntro &&
    peerReviewRange;
  const includePeerSelection =
    reviewCycle.peerReviewCycleEnabled &&
    reviewCycle.peerReviewInIntro &&
    !suppressPeerSelection &&
    peerSelectionRange;
  const includePeerFeedback =
    reviewCycle.peerReviewCycleEnabled &&
    reviewCycle.peerReviewInIntro &&
    peerFeedbackRange;
  const includeUpward =
    reviewCycle.upwardReviewCycleEnabled &&
    reviewCycle.upwardReviewInIntro &&
    upwardFeedbackRange;
  const includeSelf =
    reviewCycle.selfReflectionCycleEnabled &&
    reviewCycle.selfReflectionInIntro &&
    selfReviewRange;
  const includeManager =
    reviewCycle.managerReflectionCycleEnabled &&
    reviewCycle.managerReflectionInIntro &&
    managerReviewRange;

  const blocks: KnownBlock[] = [
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: introText,
      },
    },
    {
      type: 'divider',
    },
    includePeer
      ? {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*Peer Feedback* ${peerReviewRange}${
              includePeerSelection
                ? `\n     • Select Peers ${peerSelectionRange}`
                : ''
            }${
              includePeerFeedback
                ? `\n     • Give Feedback ${peerFeedbackRange}`
                : ''
            }`,
          },
        }
      : undefined,
    includeUpward
      ? {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*Upward Feedback* ${upwardFeedbackRange}`,
          },
        }
      : undefined,
    includeSelf
      ? {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*Self ${selfReviewProductName}* ${selfReviewRange}`,
          },
        }
      : undefined,
    includeManager
      ? {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*Manager ${managerReviewProductName}* ${managerReviewRange}`,
          },
        }
      : undefined,
    sharedBy
      ? {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*Shared By* ${sharedBy}`,
          },
        }
      : undefined,
    {
      type: 'divider',
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: "You'll receive notifications when it's time to complete each step.",
      },
    },
    {
      type: 'actions',
      elements: [
        {
          type: 'button',
          text: {
            type: 'plain_text',
            text: 'View in Flint',
            emoji: true,
          },
          value: 'home',
          url: buttonLink,
        },
      ],
    },
  ];
  const slack = blocks.filter((item) => !!item);

  const email: IEmailTemplateParams = {
    subject: `${reviewCycle.name} is starting`,
    message: Mustache.render(
      `
      <p style="{{styles}}">{{introText}}</p>
      {{#includePeer}}
        <p style="{{styles}}"><strong>Peer Feedback</strong> ${peerReviewRange}</p>
        <ul style="{{styles}} margin-top: 0;">
        {{#includePeerSelection}}
          <li>Select peers ${peerSelectionRange}</li>
        {{/includePeerSelection}}
        {{#includePeerFeedback}}
          <li>Give feedback ${peerFeedbackRange}</li>
        {{/includePeerFeedback}}
        </ul>
      {{/includePeer}}
      {{#includeUpward}}
        <p style="{{styles}}"><strong>Upward Feedback</strong> ${upwardFeedbackRange}</p>
      {{/includeUpward}}
      {{#includeSelf}}
        <p style="{{styles}}"><strong>Self ${selfReviewProductName}</strong> ${selfReviewRange}</p>
      {{/includeSelf}}
      {{#includeManager}}
      <p style="{{styles}}"><strong>Manager ${managerReviewProductName}</strong> ${managerReviewRange}
      {{/includeManager}}
      {{#sharedBy}}
        <p style="{{styles}}"><strong>Shared By</strong> ${sharedBy}</p>
      {{/sharedBy}}
      <hr style="{{styles}}">
      <p style="{{styles}}">You'll receive notifications when it's time to complete each step.</p>
    `,
      {
        introText,
        includePeer,
        peerReviewRange,
        includePeerSelection,
        peerSelectionRange,
        includePeerFeedback,
        peerFeedbackRange,
        includeUpward,
        upwardFeedbackRange,
        includeSelf,
        selfReviewProductName,
        selfReviewRange,
        includeManager,
        managerReviewProductName,
        managerReviewRange,
        sharedBy,
        styles: EmailCssStyles,
      },
    ),
    buttonText: 'View in Flint',
    buttonLink,
    summary: introText,
  };

  return { email, slack };
};

const EmailCssStyles =
  "margin-bottom:12px;Margin-bottom:12px;font-family:BlinkMacSystemFont,Segoe UI,Helvetica Neue,Arial,sans-serif,'Poppins';line-height:21px;font-weight:400;font-style:normal;font-size:16px;text-decoration:none;text-transform:none;letter-spacing:-0.64px;direction:ltr;color:#333333;text-align:left;mso-line-height-rule:exactly;mso-text-raise:2px;";
