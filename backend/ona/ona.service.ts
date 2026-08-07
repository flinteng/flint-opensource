import { FeedbackService } from '@backend/feedback/feedback.service';
import { ImpactsService } from '@backend/impacts/impacts.service';
import { UsersService } from '@backend/users/users.service';
import { Injectable } from '@nestjs/common';
import { INACTIVE_USER_ROLES, UserToken } from '@shared/types';
import { reverse, sortBy, uniqBy } from 'lodash';

@Injectable()
export class OnaService {
  constructor(
    private readonly impactsService: ImpactsService,
    private readonly feedbackService: FeedbackService,
    private readonly usersService: UsersService,
  ) {}

  async getSuggestedCollaborators(userToken: UserToken) {
    const impactTrackerCollaborators =
      (await this.getImpactTrackerCollaborators(userToken)) ?? [];
    const feedbackCollaborators =
      (await this.getFeedbackCollaborators(userToken)) ?? [];

    return uniqBy(
      [...impactTrackerCollaborators, ...feedbackCollaborators],
      'token',
    )
      .filter((user) => !INACTIVE_USER_ROLES.includes(user.role))
      .slice(0, 10);
  }

  private async getFeedbackCollaborators(userToken: UserToken) {
    const feedbackCountsByUser =
      await this.feedbackService.countGiversToReceiver(userToken);
    return await this.getSortedUsersByCount(feedbackCountsByUser);
  }

  private async getImpactTrackerCollaborators(userToken: UserToken) {
    const collaboratorCounts = await this.impactsService.getCollaboratorCounts(
      userToken,
    );
    return await this.getSortedUsersByCount(collaboratorCounts);
  }

  private async getSortedUsersByCount(
    userTokenCount: Record<UserToken, number>,
  ) {
    const userTokens: UserToken[] = Object.keys(userTokenCount) as any;
    const users = await this.usersService.findAllByTokens(userTokens);
    return reverse(sortBy(users, (user) => userTokens[user.token]));
  }
}
