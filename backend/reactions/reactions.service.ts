import { UsersService } from '@backend/users/users.service';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  EntityReactionSummaryMap,
  createReactionSummary,
} from '@shared/reactions';
import { UserMap, UserToken } from '@shared/types';
import { groupBy } from 'lodash';
import { In, Not, Repository } from 'typeorm';

import { Reaction } from './reaction.entity';

export const RECENT_EMOJIS_DEFAULTS = [
  '👍️',
  '💯',
  '🎉',
  '❤️',
  '🙌',
  '🚀',
  '✅',
  '👌',
];

@Injectable()
export class ReactionsService {
  constructor(
    @InjectRepository(Reaction)
    private readonly reactions: Repository<Reaction>,
    private readonly usersService: UsersService,
  ) {}

  async setReactions(
    entityToken: string,
    userToken: UserToken,
    emojis: string[],
  ) {
    await this.reactions.delete({
      userToken,
      entityToken,
      emoji: Not(In(emojis)),
    });
    for (const emoji of emojis) {
      await this.addReaction(userToken, emoji, entityToken);
    }
  }

  async getReactions(entityToken: string) {
    return await this.reactions.findBy({ entityToken });
  }

  async getReactionsForEntities(entityTokens: string[]) {
    const reactions = await this.reactions.findBy({
      entityToken: In(entityTokens),
    });
    return groupBy(reactions, 'entityToken');
  }

  async createReactionSummaryMap(entityTokens: string[]): Promise<{
    reactionSummaryMap: EntityReactionSummaryMap;
    userMap: UserMap;
  }> {
    if (!entityTokens || entityTokens.length === 0) {
      return { reactionSummaryMap: {}, userMap: {} };
    }

    const reactionSummaryMap: EntityReactionSummaryMap = {};
    const reactionsByEntity = await this.getReactionsForEntities(entityTokens);
    const userTokenSet = new Set<UserToken>();
    for (const entityToken of entityTokens) {
      const reactions = reactionsByEntity[entityToken];
      reactionSummaryMap[entityToken] = createReactionSummary(reactions);
      if (reactions) {
        for (const reaction of reactions) {
          userTokenSet.add(reaction.userToken);
        }
      }
    }
    const userMap = await this.usersService.createUserMap(
      Array.from(userTokenSet.values()),
    );

    return { reactionSummaryMap, userMap };
  }

  async removeReactionsByEntity(entityToken: string) {
    await this.reactions.delete({ entityToken });
  }

  private async addReaction(
    userToken: UserToken,
    emoji: string,
    entityToken: string,
  ) {
    const existingReaction = await this.reactions.findOneBy({
      userToken,
      emoji,
      entityToken,
    });
    if (existingReaction) {
      return;
    }

    await this.reactions.insert({
      userToken,
      emoji,
      entityToken,
    });
  }
}
