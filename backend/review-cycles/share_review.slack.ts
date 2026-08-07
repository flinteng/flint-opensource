import { BaseSlackController } from '@backend/common/slack/BaseSlackController';
import { createTextWithLinkBlocks, markdownBlock } from '@backend/slack/blocks';
import { ButtonActionDetails } from '@backend/slack_interactions/InteractionsHandler';
import { SlackButtonAction } from '@backend/slack_interactions/decorators';
import { UsersService } from '@backend/users/users.service';
import { Injectable } from '@nestjs/common';
import { ProductName, productDetails } from '@shared/reflections';
import { IReviewCycle, ReviewCycleToken } from '@shared/review-cycles';
import { IUser, UserToken } from '@shared/types';
import { upperFirst } from 'lodash';

import { ButtonAction } from '../slack_interactions/interactions';
import { releasedContent } from './releasedContent';
import { ReviewCyclesService } from './review-cycles.service';
import { ReviewsService } from './review.service';

export interface ShareReviewButtonValue {
  reviewCycleToken: ReviewCycleToken;
  participantToken: UserToken;
}

export type JSONShareReviewButtonValue = string;

@Injectable()
export class ShareReviewSlackController extends BaseSlackController {
  constructor(
    private readonly usersService: UsersService,
    private readonly reviewCyclesService: ReviewCyclesService,
    private readonly reviewsService: ReviewsService,
  ) {
    super();
  }

  @SlackButtonAction(ButtonAction.SHARE_REVIEWS)
  async handleBlockAction({
    user: currentUser,
    actionValue,
    updateMessage,
  }: ButtonActionDetails<JSONShareReviewButtonValue>) {
    const { reviewCycleToken, participantToken }: ShareReviewButtonValue =
      JSON.parse(actionValue);
    const reviewCycle = await this.reviewCyclesService.findOne({
      where: {
        token: reviewCycleToken,
        organizationToken: currentUser.organizationToken,
      },
    });
    if (!reviewCycle) {
      return;
    }
    const { managerReviewProductName } = reviewCycle;

    const user = await this.usersService.getOrganizationUser(
      participantToken,
      currentUser.organizationToken,
    );
    if (!user) {
      return;
    }
    const released = await this.reviewCyclesService.releaseCycleContent(
      reviewCycleToken,
      currentUser,
      participantToken,
    );
    if (released === 'not-found') {
      await updateMessage([markdownBlock('This request is no longer active.')]);
      return;
    }

    if (released === 'no-permission') {
      const text = await this.noPermissionMessage(
        reviewCycle,
        user,
        managerReviewProductName,
      );
      await updateMessage(
        createTextWithLinkBlocks({
          text,
          url: `${process.env.FLINT_WEB_URL}/cycles/${reviewCycleToken}`,
        }),
      );
      return;
    }

    if (!released.feedbackReleased && !released.managerReviewReleased) {
      const text = await this.alreadyReleasedMessage(
        reviewCycleToken,
        participantToken,
        managerReviewProductName,
      );

      await updateMessage(
        createTextWithLinkBlocks({
          text,
          url: `${process.env.FLINT_WEB_URL}/cycles/${reviewCycleToken}`,
        }),
      );
      return;
    }
    const { content, count } = releasedContent({
      ...released,
      managerReviewProductName,
    });

    const prefix = released.managerReviewReleased ? 'Your ' : '';
    const text = `${prefix}${content} for ${user.name} ${
      count === 1 ? 'has' : 'have'
    } been shared`;
    await updateMessage(
      createTextWithLinkBlocks({
        text: upperFirst(text),
        url: `${process.env.FLINT_WEB_URL}/cycles/${reviewCycleToken}`,
      }),
    );
  }

  private async alreadyReleasedMessage(
    reviewCycleToken: ReviewCycleToken,
    participantToken: UserToken,
    managerReviewProductName: ProductName,
  ) {
    const feedbackAlreadyReleased =
      await this.reviewCyclesService.isFeedbackReleased(
        reviewCycleToken,
        participantToken,
      );
    const reviewAlreadyReleased =
      await this.reviewsService.isManagerReviewReleased(
        reviewCycleToken,
        participantToken,
      );
    const content = [
      reviewAlreadyReleased
        ? `Your ${productDetails(managerReviewProductName).lowerCase}`
        : null,
      feedbackAlreadyReleased ? 'peer feedback' : null,
    ].filter((s) => !!s);
    const contentStr = content.join(' and ');
    return upperFirst(
      `${contentStr} ${
        content.length === 1 ? 'has' : 'have'
      } already been shared`,
    );
  }

  private async noPermissionMessage(
    reviewCycle: IReviewCycle,
    participant: IUser,
    managerReviewProductName: ProductName,
  ) {
    const content = [
      reviewCycle.managerReflectionCycleEnabled
        ? `${productDetails(managerReviewProductName).lowerCase}`
        : null,
      reviewCycle.peerReviewCycleEnabled ? 'peer feedback' : null,
    ].filter((s) => !!s);
    const contentStr = content.join(' or ');
    return `You no longer have permission to release ${contentStr} to ${participant.name}`;
  }
}
