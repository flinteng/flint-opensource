import { ISessionUserSnapshot } from '@backend/auth/session_user';
import { markdownToRichTextBlock } from '@backend/common/slack/markdownToRichTextBlock';
import { markdownBlock } from '@backend/slack/blocks';
import { SlackNotificationsService } from '@backend/slack/notifications/slack_notifications.service';
import { SurveyCycle } from '@backend/surveys/survey-cycle.entity';
import { SurveyCyclesService } from '@backend/surveys/survey-cycles.service';
import { UsersService } from '@backend/users/users.service';
import { Injectable } from '@nestjs/common';
import { SendMessageRequest, messageHeaderPrefix } from '@shared/messages';
import { NotificationType } from '@shared/notitifications';
import { UserToken, isUserToken } from '@shared/types';

@Injectable()
export class MessagesService {
  constructor(
    private readonly usersService: UsersService,
    private readonly slackNotificationsService: SlackNotificationsService,
    private readonly surveyCyclesService: SurveyCyclesService,
  ) {}

  async sendMessage(
    currentUser: ISessionUserSnapshot,
    request: SendMessageRequest,
  ) {
    const receivers: UserToken[] = [];
    if (isUserToken(request.audience)) {
      receivers.push(request.audience);
    } else if (SurveyCycle.isToken(request.audience)) {
      const surveyCycle = await this.surveyCyclesService.findOne({
        where: {
          token: request.audience,
          organizationToken: currentUser.organizationToken,
        },
        relations: { participants: true },
      });
      receivers.push(...surveyCycle.participants.map((p) => p.userToken));
    }
    if (receivers.length === 0) {
      return false;
    }
    const name = currentUser.slackId
      ? `<@${currentUser.slackId}>`
      : currentUser.name;
    const headerBlock = markdownBlock(`_${messageHeaderPrefix} ${name}_:`);
    const messageBlock = markdownToRichTextBlock(request.markdown);

    const blocks = [headerBlock, markdownBlock(' '), messageBlock];
    const users = await this.usersService.getOrganizationUsers(
      receivers,
      currentUser.organizationToken,
    );
    for (const user of users) {
      await this.slackNotificationsService.sendNotification(
        user,
        blocks,
        NotificationType.CUSTOM_USER_DEFINED_MESSAGE,
      );
    }
    return true;
  }
}
