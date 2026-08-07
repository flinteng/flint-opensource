import { Notification } from '@backend/notifications/notification.entity';
import { NotificationTemplate } from '@backend/notifications/notification_template.entity';
import { NotificationsService } from '@backend/notifications/notifications.service';
import { OrganizationsService } from '@backend/organizations/organizations.service';
import { UsersService } from '@backend/users/users.service';
import {
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  forwardRef,
} from '@nestjs/common';
import {
  INotification,
  NotificationStatus,
  NotificationType,
} from '@shared/notitifications';
import {
  ENROLLED_CUSTOMER_USER_ROLES,
  IUser,
  OrganizationToken,
  isOrganizationToken,
} from '@shared/types';
import { KnownBlock } from '@slack/types';
import { IS_DEVELOPMENT, IS_PRODUCTION } from '@web/common/const';
import { mapKeys, template } from 'lodash';

import { SlackAccessChecker } from '../SlackAccessChecker';
import { extractTextFromBlocks, textBlock } from '../blocks';
import { SlackAccessService } from '../slack_access.service';
import { SlackTrackingService } from '../slack_tracking.service';

@Injectable()
export class SlackNotificationsService {
  private readonly logger = new Logger(SlackNotificationsService.name);
  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly organizationService: OrganizationsService,
    private readonly slackAccessService: SlackAccessService,
    private readonly usersService: UsersService,
    private readonly slackTrackingService: SlackTrackingService,
    @Inject(forwardRef(() => SlackAccessChecker))
    private readonly slackAccessChecker: SlackAccessChecker,
  ) {}

  async sendTrackedMessageToUser(
    user: IUser,
    notificationTemplate: NotificationTemplate,
    placeholderValues?: Record<string, string>,
  ) {
    const blocksTemplate = template(notificationTemplate.blocks);
    const templateValues = mapKeys(placeholderValues, (_value, key) =>
      key.slice(2, -1),
    );
    const blocksJson = blocksTemplate({
      ...templateValues,
      name: user.name,
      flintUrl: process.env.FLINT_WEB_URL,
    });
    const parsedBlocks: KnownBlock[] = JSON.parse(blocksJson);

    const notification = await this.notificationsService.createNotification({
      userToken: user.token,
      organizationToken: user.organizationToken,
      type: notificationTemplate.type as any,
      slackChannel: user.slackId,
      content: JSON.stringify(parsedBlocks),
    });

    await this.slackTrackingService.addSlackTrackingMetadata(
      notification.token,
      notificationTemplate.token,
      parsedBlocks,
    );

    await this.sendSlackMessage(user, notification, parsedBlocks);
  }

  async sendNotification(
    user: IUser,
    blocks: KnownBlock[],
    notificationType: NotificationType,
    resentFrom?: INotification['token'],
  ) {
    const notification = await this.notificationsService.createNotification({
      userToken: user.token,
      organizationToken: user.organizationToken,
      type: notificationType,
      slackChannel: user.slackId,
      content: JSON.stringify(blocks),
      resentFrom,
    });
    return await this.sendSlackMessage(user, notification, blocks);
  }

  async sendMessageToChannel(
    channelName: string,
    blocks: KnownBlock[],
    organizationToken: OrganizationToken,
  ) {
    const text = extractTextFromBlocks(blocks);
    const messageMetadata = {
      channelName,
      text,
      organizationToken,
    };
    this.logger.log('Sending message to channel');
    this.logger.log(messageMetadata);

    const channel = await this.findChannel(channelName, organizationToken);
    try {
      await this.sendMessage(
        { channel: channel.id, blocks, text },
        organizationToken,
      );
    } catch (error) {
      this.logger.error(
        `Unable to send message to channel: ${channel?.id ?? '???'}`,
      );
      this.logger.error(error);
    }
  }

  async sendMessage(
    message: ISlackMessage,
    organizationToken: OrganizationToken,
  ) {
    const client = await this.slackAccessService.getSlackClient(
      organizationToken,
    );
    await client.chat.postMessage({
      channel: message.channel,
      blocks: message.blocks,
      text: message.text,
      unfurl_links: false,
      unfurl_media: false,
    });
  }

  async sendInternalNotification(text: string) {
    this.logger.log('Internal Notification:', text);
    if (IS_DEVELOPMENT) {
      return;
    }

    const channel = process.env.FLINT_INTERNAL_NOTIFICATIONS_CHANNEL;
    const organizationToken = process.env
      .FLINT_INTERNAL_ORGANIZATION_TOKEN as OrganizationToken;
    try {
      await this.sendMessage(
        {
          channel,
          text,
        },
        organizationToken,
      );
    } catch (error) {
      this.logger.error(`Failed to send internal notification`, {
        text,
        error,
      });
    }
  }

  async sendInternalPreview(blocks: KnownBlock[]) {
    const flintInternalOrganizationToken =
      process.env.FLINT_INTERNAL_ORGANIZATION_TOKEN;

    if (!isOrganizationToken(flintInternalOrganizationToken)) {
      throw new Error(
        `FLINT_INTERNAL_ORGANIZATION_TOKEN is not a valid OrganizationToken`,
      );
    }

    await this.sendMessageToChannel(
      process.env.FLINT_INTERNAL_PREVIEW_CHANNEL,
      blocks,
      flintInternalOrganizationToken,
    );
  }

  async resendNotification(notificationToken: INotification['token']) {
    const notification = await this.notificationsService.findOne({
      where: { token: notificationToken },
    });
    if (!notification) {
      throw new NotFoundException();
    }

    const user = await this.usersService.getByToken(notification.userToken);
    if (!user) {
      throw new NotFoundException('User does not exist');
    }
    const blocks: KnownBlock[] = JSON.parse(notification.content);

    const resentNotification = await this.sendNotification(
      user,
      blocks,
      notification.type,
      notificationToken,
    );
    await this.notificationsService.updateNotification(notification, {
      resentBy: resentNotification.token,
    });
    return resentNotification;
  }

  async deleteUserMessage(user: IUser, messageTimestamp: string) {
    const client = await this.slackAccessService.getSlackClient(
      user.organizationToken,
    );
    await client.chat.delete({
      channel: user.slackId,
      ts: messageTimestamp,
    });
  }

  async updateUserMessage(
    user: IUser,
    channel: string,
    messageTimestamp: string,
    blocks: KnownBlock[],
  ) {
    const client = await this.slackAccessService.getSlackClient(
      user.organizationToken,
    );
    await client.chat.update({
      channel,
      ts: messageTimestamp,
      blocks,
    });
  }

  private async sendSlackMessage(
    user: IUser,
    notification: Notification,
    blocks: KnownBlock[],
  ) {
    const messageMetadata = {
      userToken: user.token,
      text: extractTextFromBlocks(blocks),
      organizationToken: user.organizationToken,
    };
    this.logger.log('Sending message to user', messageMetadata);

    if (!ENROLLED_CUSTOMER_USER_ROLES.includes(user.role)) {
      this.logger.error(
        `Attempting to send notification ${notification.type} to user who isn't active (${user.role})`,
      );
      return await this.notificationsService.updateNotification(notification, {
        status: NotificationStatus.ERROR,
        error: `User is not active: ${user.role}`,
      });
    }

    if (user.disableNotifications) {
      this.logger.log(
        `Notifications disabled for ${user.token} - skipping notification ${notification.type}`,
      );
      return await this.notificationsService.updateNotification(notification, {
        status: NotificationStatus.SKIP,
      });
    }

    const sentDebugMessage = await this.sendDebugMessage(
      user,
      notification,
      blocks,
    );
    if (sentDebugMessage) {
      return await this.notificationsService.updateNotification(notification, {
        status: NotificationStatus.DEBUG_SENT,
      });
    } else if (user.slackId) {
      try {
        await this.sendMessage(
          {
            channel: user.slackId,
            blocks,
            text: messageMetadata.text,
          },
          user.organizationToken,
        );
        return await this.notificationsService.updateNotification(
          notification,
          {
            status: NotificationStatus.SENT,
          },
        );
      } catch (error) {
        this.logger.error(`Unable to send message to user: ${user.slackId}`);
        this.logger.error(error);
        const updatedNotification =
          await this.notificationsService.updateNotification(notification, {
            status: NotificationStatus.ERROR,
            error: error.message,
          });

        await this.slackAccessChecker.handleSlackFailure(
          user.organizationToken,
          error,
        );

        return updatedNotification;
      }
    } else {
      this.logger.error(
        `Unable to send message to user with no slackId`,
        messageMetadata,
      );
      await this.sendInternalNotification(
        `Unable to send message to user with no slackId: (${notification.type},${user.token},${user.organizationToken})`,
      );
      return await this.notificationsService.updateNotification(notification, {
        status: NotificationStatus.ERROR,
        error: `Unable to send message to user with no slackId`,
      });
    }
  }

  private async sendDebugMessage(
    user: IUser,
    notification: Notification,
    blocks: KnownBlock[],
  ) {
    const organization = await this.organizationService.getByToken(
      user.organizationToken,
    );
    if (!organization.debugChannel || IS_PRODUCTION) {
      return false;
    }

    const flintOrganizationToken = process.env
      .FLINT_INTERNAL_ORGANIZATION_TOKEN as OrganizationToken;
    try {
      await this.sendMessageToChannel(
        organization.debugChannel,
        [
          textBlock(`${notification.type} notification sent to ${user.name}:`),
          {
            type: 'divider',
          },
          ...blocks,
        ],
        flintOrganizationToken,
      );
      return true;
    } catch (error) {
      this.logger.error(`Failed to send debug message`);
      this.logger.error(error);
      return false;
    }
  }

  private async findChannel(
    name: string,
    organizationToken: OrganizationToken,
  ) {
    const client = await this.slackAccessService.getSlackClient(
      organizationToken,
    );
    const data = await client.conversations.list();
    if (data.ok) {
      const channel = data.channels.find((channel) => channel.name === name);
      return channel;
    }

    throw new Error(data.error);
  }

  private async authHeaders(organizationToken: OrganizationToken) {
    const slackAccess = await this.slackAccessService.getSlackAccess(
      organizationToken,
    );
    if (!slackAccess?.accessToken) {
      throw new Error(`${organizationToken} does not have slack configured`);
    }

    return {
      Authorization: `Bearer ${slackAccess.accessToken}`,
    };
  }
}

interface ISlackMessage {
  channel: string;
  blocks?: KnownBlock[];
  text: string;
}
