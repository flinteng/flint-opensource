import { CurrentUser } from '@backend/auth/current-user.decorator';
import { ISessionUserSnapshot } from '@backend/auth/session_user';
import { UsersService } from '@backend/users/users.service';
import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { IReactionsResponse } from '@shared/reactions';
import { uniq } from 'lodash';

import { ReactionsService } from './reactions.service';

@Controller('reactions')
export class ReactionsController {
  constructor(
    private readonly reactionsService: ReactionsService,
    private readonly usersService: UsersService,
  ) {}

  @Get(':entityToken')
  async getImpactReactions(
    @Param('entityToken') entityToken: string,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ): Promise<IReactionsResponse> {
    const reactions = await this.reactionsService.getReactions(entityToken);
    const userTokens = uniq(
      reactions
        .map((reaction) => reaction.userToken)
        .concat([currentUser.token]),
    );
    const userMap = await this.usersService.createUserMap(userTokens);
    return { reactions, userMap };
  }

  @Put(':entityToken')
  async setImpactReactions(
    @Param('entityToken') entityToken: string,
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Body() reactions: string[],
  ) {
    await this.reactionsService.setReactions(
      entityToken,
      currentUser.token,
      reactions,
    );
  }
}
