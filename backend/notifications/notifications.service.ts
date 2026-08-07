import { UsersService } from '@backend/users/users.service';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import SendGrid from '@sendgrid/mail';
import {
  INotificationTemplate,
  NotificationStatus,
  NotificationTransport,
  NotificationType,
} from '@shared/notitifications';
import { IUser, UserToken } from '@shared/types';
import fs from 'fs/promises';
import { assign } from 'lodash';
import Mustache from 'mustache';
import path from 'path';
import { FindManyOptions, FindOneOptions, Repository } from 'typeorm';

import { Notification } from './notification.entity';
import { NotificationTemplate } from './notification_template.entity';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectRepository(Notification)
    private readonly notifications: Repository<Notification>,
    @InjectRepository(NotificationTemplate)
    private readonly notificationTemplates: Repository<NotificationTemplate>,
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
  ) {
    SendGrid.setApiKey(this.configService.get<string>('SENDGRID_API_KEY'));
  }

  async getEmailHtml(type: string) {
    const html = await fs.readFile(
      path.resolve(__dirname, '..', '..', 'assets', 'emails', `${type}.html`),
    );
    return html.toString('utf8');
  }

  async sendExternalEmail(
    recipient: IEmailRecipient,
    emailDetails: TransactionalEmail,
  ) {
    const templateHtml = await this.getEmailHtml('TRANSACTIONAL');
    const html = Mustache.render(templateHtml, {
      emailFlintLogo: process.env.EMAIL_FLINT_LOGO,
      ...emailDetails,
    });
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

  async sendEmailNotification(
    recipient: IUser,
    subject: string,
    type: NotificationType,
    contentHtml?: string,
  ) {
    const html = contentHtml ?? (await this.getEmailHtml(type));
    const mail: SendGrid.MailDataRequired = {
      subject,
      html,
      to: { name: recipient.name, email: recipient.email },
      from: {
        name: process.env.EMAIL_SENDER_NAME,
        email: process.env.EMAIL_SENDER_EMAIL,
      },
    };
    const notification = await this.createNotification({
      userToken: recipient.token,
      organizationToken: recipient.organizationToken,
      transport: NotificationTransport.EMAIL,
      content: JSON.stringify(mail),
      type,
    });
    try {
      await SendGrid.send(mail);
      await this.updateNotification(notification, {
        status: NotificationStatus.SENT,
      });
    } catch (error) {
      this.logger.error(error.message);
      await this.updateNotification(notification, {
        status: NotificationStatus.ERROR,
        error: error.message,
      });
    }
    return notification;
  }

  async createNotification(attrs: Partial<Notification>) {
    const token = Notification.generateToken();
    await this.notifications.insert({
      ...attrs,
      token,
    });
    return await this.notifications.findOneBy({ token });
  }

  findMostRecent(userToken: UserToken, type: NotificationType) {
    return this.findOne({
      where: {
        userToken,
        type,
        status: NotificationStatus.SENT,
      },
      order: {
        createdDate: 'DESC',
      },
    });
  }

  findOne(options: FindOneOptions<Notification>) {
    return this.notifications.findOne(options);
  }

  async updateNotification(
    notification: Notification,
    attrs: Partial<Notification>,
  ) {
    assign(notification, attrs);
    return await this.notifications.save(notification);
  }

  async find(options?: FindManyOptions<Notification>) {
    return await this.notifications.find(options);
  }

  async findAndCount(options?: FindManyOptions<Notification>) {
    return await this.notifications.findAndCount(options);
  }

  async insertTemplate(attrs: Partial<INotificationTemplate>) {
    const token = NotificationTemplate.generateToken();
    await this.notificationTemplates.insert({ token, ...attrs });
    return await this.notificationTemplates.findOneBy({ token });
  }

  async listTemplates() {
    return await this.notificationTemplates.find({
      order: {
        type: 'ASC',
      },
    });
  }

  async getTemplateByToken(notificationTemplateToken: string) {
    return await this.notificationTemplates.findOneBy({
      token: notificationTemplateToken,
    });
  }

  async updateTemplate(
    token: string,
    { blocks, type }: Partial<INotificationTemplate>,
  ) {
    const template = await this.notificationTemplates.findOneBy({ token });
    if (blocks) {
      template.blocks = blocks;
    }
    if (type) {
      template.type = type;
    }
    await this.notificationTemplates.save(template);
    return template;
  }

  async deleteTemplate(token: string) {
    await this.notificationTemplates.delete({ token });
  }
}

interface TransactionalEmail {
  subject: string;
  title: string;
  message: string;
  buttonText: string;
  buttonLink: string;
}

interface IEmailRecipient {
  name?: string;
  email: string;
}
