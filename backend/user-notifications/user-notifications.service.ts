import {
  EmailService,
  IEmailTemplateParams,
} from '@backend/email/email.service';
import { SlackNotificationsService } from '@backend/slack/notifications/slack_notifications.service';
import { Injectable, Logger } from '@nestjs/common';
import { INotification, NotificationType } from '@shared/notitifications';
import { IUser } from '@shared/types';
import { KnownBlock } from '@slack/types';

export interface IUserNotification {
  recipient: IUser;
  slack: KnownBlock[];
  email?: IEmailTemplateParams;
  type: NotificationType;
}

export type IUserNotificationContent = Pick<
  IUserNotification,
  'email' | 'slack'
>;

@Injectable()
export class UserNotificationsService {
  private readonly logger = new Logger(UserNotificationsService.name);

  constructor(
    private readonly slackNotificationsService: SlackNotificationsService,
    private readonly emailService: EmailService,
  ) {}

  async send({
    recipient,
    slack: blocks,
    email,
    type,
  }: IUserNotification): Promise<INotification | undefined> {
    if (recipient.slackId) {
      return await this.slackNotificationsService.sendNotification(
        recipient,
        blocks,
        type,
      );
    } else if (email) {
      return await this.emailService.sendNotification(recipient, email, type);
    } else {
      await this.slackNotificationsService.sendInternalNotification(
        `🚨 Could not send notification. Recipient does not have a slackId and no email notification details exist yet. (${recipient.token},${recipient.organizationToken},${type})`,
      );
    }

    this.logger.error(
      `No available transport to send notification ${type} to ${recipient.token}`,
    );
  }
}
