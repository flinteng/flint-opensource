import { CurrentUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { ISessionUserSnapshot } from '@backend/auth/session_user';
import { ReactionsService } from '@backend/reactions/reactions.service';
import { UsersService } from '@backend/users/users.service';
import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { IComment } from '@shared/comments';
import { CUSTOMER_USER_ROLES, ISearchResults, UserRole } from '@shared/types';

import { CommentsService } from './comments.service';

@Controller('comments')
@UseGuards(RolesGuard)
@Roles(...CUSTOMER_USER_ROLES, UserRole.SUPER)
export class CommentsController {
  constructor(
    private readonly commentsService: CommentsService,
    private readonly usersService: UsersService,
    private readonly reactionsService: ReactionsService,
  ) {}

  @Patch(':commentToken')
  async updateComment(
    @Param('commentToken') commentToken: string,
    @Body('text') commentText: string,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    const comment = await this.commentsService.getByToken(commentToken);
    if (!comment || comment.authorToken !== currentUser.token) {
      throw new NotFoundException();
    }

    await this.commentsService.update(commentToken, commentText);
  }

  @Delete(':commentToken')
  async removeComment(
    @Param('commentToken') commentToken: string,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    const comment = await this.commentsService.getByToken(commentToken);
    if (!comment || comment.authorToken !== currentUser.token) {
      throw new NotFoundException();
    }

    await this.commentsService.delete(commentToken);
  }

  @Post()
  async addComment(
    @Body('entityToken') entityToken: string,
    @Body('text') text: string,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    await this.commentsService.add(currentUser, text, entityToken);
  }

  @Get(':entityToken')
  @Roles(...CUSTOMER_USER_ROLES)
  async entityComments(
    @Param('entityToken') entityToken: string,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ): Promise<ISearchResults<IComment>> {
    const results = await this.commentsService.findByEntity(
      entityToken,
      currentUser.organizationToken,
    );
    const entityTokens = results.map((comment) => comment.token);
    const { reactionSummaryMap, userMap } =
      await this.reactionsService.createReactionSummaryMap(entityTokens);
    const authorTokens = results.map((comment) => comment.authorToken);
    await this.usersService.createUserMap(authorTokens, userMap);
    return { results, userMap, total: results.length, reactionSummaryMap };
  }
}
