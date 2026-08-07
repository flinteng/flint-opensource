import { UsersService } from '@backend/users/users.service';
import { Injectable } from '@nestjs/common';
import { IUser } from '@shared/types';
import { Button, KnownBlock } from '@slack/types';

import { KnownInteraction } from '../slack_interactions/interactions';
import { blockChildren, isButton } from './blocks';
import { SlackAccessService } from './slack_access.service';

export interface FlintInteractionMetadata {
  version: '1';
  notificationToken: string;
  notificationTemplateToken: string;
  actionId?: string;
  originalValue?: string;
}

@Injectable()
export class SlackTrackingService {
  constructor(
    private readonly usersService: UsersService,
    private readonly slackAccessService: SlackAccessService,
  ) {}

  async parseInteractionMetadata(
    payload: KnownInteraction,
  ): Promise<{ user: IUser; metadata: FlintInteractionMetadata } | null> {
    if (
      payload.type !== 'block_actions' ||
      payload.actions.length !== 1 ||
      !isButton(payload.actions[0])
    ) {
      return null;
    }
    const metadata = this.extractMetadata(payload.actions[0].value);
    if (!metadata) {
      return null;
    }
    const slackAccess = await this.slackAccessService.getBySlackId(
      payload.user.team_id,
    );
    if (!slackAccess) {
      return null;
    }

    const user = await this.usersService.getBySlackId(
      slackAccess.organizationToken,
      payload.user.id,
    );
    if (!user) {
      return null;
    }

    return { user, metadata };
  }

  async addSlackTrackingMetadata(
    notificationToken: string,
    notificationTemplateToken: string,
    blocks: KnownBlock[],
  ) {
    const search = [...blocks];

    while (search.length) {
      const next = search.pop();
      const [childBlocks, childActions] = blockChildren(next);
      search.push(...childBlocks);
      for (const action of childActions) {
        if (!isButton(action)) {
          continue;
        }
        action.value = this.generateActionTrackingValue(
          notificationToken,
          notificationTemplateToken,
          action,
        );
      }
    }
  }

  private extractMetadata(
    maybeMetadata: string,
  ): FlintInteractionMetadata | null {
    if (!maybeMetadata) {
      return null;
    }
    let parsed: any;
    try {
      parsed = JSON.parse(maybeMetadata);
    } catch (e) {
      return null;
    }

    if (
      !parsed ||
      parsed.version !== '1' ||
      !parsed.notificationToken ||
      !parsed.notificationTemplateToken
    ) {
      return null;
    }
    return {
      version: '1',
      notificationToken: parsed.notificationToken,
      notificationTemplateToken: parsed.notificationTemplateToken,
      actionId: parsed.actionId,
      originalValue: parsed.originalValue,
    };
  }

  private generateActionTrackingValue(
    notificationToken: string,
    notificationTemplateToken: string,
    action: Button,
  ): string {
    const tracking: FlintInteractionMetadata = {
      version: '1',
      notificationToken,
      notificationTemplateToken,
      actionId: action.action_id,
      originalValue: action.value,
    };
    return JSON.stringify(tracking);
  }
}
