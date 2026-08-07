import { FeaturesService } from '@backend/features/features.service';
import { NotificationsService } from '@backend/notifications/notifications.service';
import { UsersService } from '@backend/users/users.service';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import SendGrid from '@sendgrid/mail';
import { Feature } from '@shared/features';
import {
  INotification,
  NotificationStatus,
  NotificationTransport,
  NotificationType,
} from '@shared/notitifications';
import { CUSTOMER_USER_ROLES, IUser } from '@shared/types';
import fs from 'fs/promises';
import Mustache from 'mustache';
import path from 'path';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly featuresService: FeaturesService,
    private readonly usersService: UsersService,
  ) {
    SendGrid.setApiKey(process.env.SENDGRID_API_KEY);
  }

  async formatTransactionalEmail(details: IEmailTemplateParams) {
    const html = await fs.readFile(
      path.resolve(
        __dirname,
        '..',
        '..',
        'assets',
        'emails',
        `TRANSACTIONAL.html`,
      ),
    );
    const templateHtml = html.toString('utf8');
    return Mustache.render(templateHtml, {
      ...details,
      emailFlintLogo: process.env.EMAIL_FLINT_LOGO,
    });
  }

  async sendExternalEmail(
    recipient: IEmailRecipient,
    emailDetails: IEmailTemplateParams,
  ) {
    const html = await this.formatTransactionalEmail(emailDetails);
    try {
      const mail: SendGrid.MailDataRequired = {
        subject: emailDetails.subject,
        html,
        to: { name: recipient.name, email: recipient.email },
        from: {
          name: process.env.EMAIL_SENDER_NAME,
          email: process.env.EMAIL_SENDER_EMAIL,
        },
      };
      await SendGrid.send(mail);
    } catch (error) {
      this.logger.error(error.message);
    }
  }

  async resendNotification(notificationToken: INotification['token']) {
    const notification = await this.notificationsService.findOne({
      where: { token: notificationToken },
    });
    if (!notification) {
      throw new NotFoundException();
    }

    const recipient = await this.usersService.getByToken(
      notification.userToken,
    );
    if (!recipient) {
      throw new NotFoundException('User does not exist');
    }
    const email: IEmailTemplateParams = JSON.parse(notification.content);

    const resentNotification = await this.sendNotification(
      recipient,
      email,
      notification.type,
    );
    await this.notificationsService.updateNotification(notification, {
      resentBy: resentNotification.token,
    });
    return resentNotification;
  }

  async sendNotification(
    recipient: IUser,
    email: IEmailTemplateParams,
    type: NotificationType,
  ): Promise<INotification> {
    const emailNotificationsEnabled = await this.featuresService.booleanValue(
      Feature.EMAIL_NOTIFICATIONS,
      recipient.organizationToken,
    );
    if (!emailNotificationsEnabled) {
      const error = `Attempting to send an email notification ${type} to a user (${recipient.token}) on an org (${recipient.organizationToken}) where EMAIL_NOTIFICATIONS is not enabled`;
      this.logger.error(error);
      return await this.notificationsService.createNotification({
        userToken: recipient.token,
        organizationToken: recipient.organizationToken,
        transport: NotificationTransport.EMAIL,
        content: JSON.stringify(email),
        type,
        status: NotificationStatus.ERROR,
        error,
      });
    }

    if (!CUSTOMER_USER_ROLES.includes(recipient.role)) {
      this.logger.error(
        `Attempting to send notification ${type} to user who isn't active (${recipient.role})`,
      );
      return await this.notificationsService.createNotification({
        userToken: recipient.token,
        organizationToken: recipient.organizationToken,
        transport: NotificationTransport.EMAIL,
        content: JSON.stringify(email),
        type,
        status: NotificationStatus.ERROR,
        error: `User is not active: ${recipient.role}`,
      });
    }

    if (recipient.disableNotifications) {
      this.logger.log(
        `Notifications disabled for ${recipient.token} - skipping notification ${type}`,
      );
      return await this.notificationsService.createNotification({
        userToken: recipient.token,
        organizationToken: recipient.organizationToken,
        transport: NotificationTransport.EMAIL,
        content: JSON.stringify(email),
        type,
        status: NotificationStatus.SKIP,
      });
    }

    const html = await this.formatTransactionalEmail(email);
    const notification = await this.notificationsService.createNotification({
      userToken: recipient.token,
      organizationToken: recipient.organizationToken,
      transport: NotificationTransport.EMAIL,
      content: JSON.stringify(email),
      type,
    });
    try {
      await SendGrid.send({
        subject: email.subject,
        html,
        to: recipient,
        from: {
          name: process.env.EMAIL_SENDER_NAME,
          email: process.env.EMAIL_SENDER_EMAIL,
        },
      });
      await this.notificationsService.updateNotification(notification, {
        status: NotificationStatus.SENT,
      });
    } catch (error) {
      this.logger.error(error.message);
      await this.notificationsService.updateNotification(notification, {
        status: NotificationStatus.ERROR,
        error: error.message,
      });
      this.logger.error(JSON.stringify(error, ' ' as any, 2));
    }
    return notification;
  }
}

export interface IEmailTemplateParams {
  subject: string;
  title?: string;
  summary?: string;
  message: string;
  buttonText?: string;
  buttonLink?: string;
}

interface IEmailRecipient {
  name?: string;
  email: string;
}
