import { CurrentUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { ISessionUserSnapshot } from '@backend/auth/session_user';
import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Post,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { GithubPullToken } from '@shared/github';
import { ISuggestedEntry } from '@shared/impacts';
import { CUSTOMER_USER_ROLES } from '@shared/types';

import { PullRequestSuggestedEntry } from './PullRequestSuggestedEntry';

@Controller('github-suggestions')
@UseGuards(RolesGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class GithubSuggestionsController {
  constructor(
    private readonly pullRequestSuggestedEntry: PullRequestSuggestedEntry,
  ) {}

  /**
   * This endpoint is used by the FE to initiate a chat completion used to suggest
   * a journal entry from a set of pull requests. The FE calls this endpoint and then
   * polls `GET suggested_entry/:chatCompletionToken` until suggestion details are ready
   */
  @Post('suggested_entry')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  createPullRequestSuggestedEntry(
    @Body('githubPullTokens') githubPullTokens: GithubPullToken[],
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ): Promise<ISuggestedEntry> {
    return this.pullRequestSuggestedEntry.create(githubPullTokens, currentUser);
  }
}
