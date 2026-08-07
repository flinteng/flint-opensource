import { IEmailTemplateParams } from '@backend/email/email.service';
import { OrganizationsService } from '@backend/organizations/organizations.service';
import { BlockBuilder, linkButton } from '@backend/slack/blocks';
import {
  IUserNotificationContent,
  UserNotificationsService,
} from '@backend/user-notifications/user-notifications.service';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { NotificationType } from '@shared/notitifications';
import { OneOnOneToken } from '@shared/one-on-one';
import { IUser, OrganizationToken } from '@shared/types';
import { KnownBlock } from '@slack/types';
import Mustache from 'mustache';
import { IsNull, Repository } from 'typeorm';

import { sortedActionItems, sortedAgendaItems } from './common';
import { OneOnOne } from './one-on-one.entity';

@Injectable()
export class OneOnOneAutomationService {
  constructor(
    @InjectRepository(OneOnOne)
    private readonly oneOnOnes: Repository<OneOnOne>,
    private readonly userNotificationsService: UserNotificationsService,
    private readonly organizationsService: OrganizationsService,
  ) {}

  async sendOneOnOneReminder(
    oneOnOneToken: OneOnOneToken,
    organizationToken: OrganizationToken,
  ) {
    const oneOnOne = await this.oneOnOnes.findOne({
      where: {
        token: oneOnOneToken,
        organizationToken,
        endedDate: IsNull(),
      },
      relations: [
        'ownerUser',
        'counterpartUser',
        'agenda',
        'agenda.goals',
        'agenda.journalEntries',
        'actionItems',
      ],
    });
    if (!oneOnOne || oneOnOne.endedDate) {
      return;
    }

    const organization = await this.organizationsService.getByToken(
      organizationToken,
    );
    if (!organization?.activationDate) {
      return;
    }

    await this.userNotificationsService.send({
      recipient: oneOnOne.ownerUser,
      type: NotificationType.BASIC_ONE_ON_ONE_REMINDER,
      ...this.renderOneOnOneReminder(oneOnOne.counterpartUser, oneOnOne),
    });
    await this.userNotificationsService.send({
      recipient: oneOnOne.counterpartUser,
      type: NotificationType.BASIC_ONE_ON_ONE_REMINDER,
      ...this.renderOneOnOneReminder(oneOnOne.ownerUser, oneOnOne),
    });
  }

  private renderOneOnOneReminder(
    otherUser: IUser,
    oneOnOne: OneOnOne,
  ): IUserNotificationContent {
    const agenda = sortedAgendaItems(oneOnOne);
    const actionItems = sortedActionItems(oneOnOne);
    const message = `Get ready for your 1-on-1 with ${otherUser.name}`;
    const builder = new BlockBuilder().text(message);
    if (agenda?.length > 0) {
      builder
        .mrkdwn('*Agenda*')
        .list(
          agenda.map((item) =>
            item.completedDate ? `~${item.text}~` : item.text,
          ),
        );
    }
    if (actionItems.length > 0) {
      builder
        .mrkdwn('*Action Items*')
        .list(
          actionItems.map((item) =>
            item.completedDate ? `~${item.text}~` : item.text,
          ),
        );
    }
    builder.actions([
      linkButton(
        `${process.env.FLINT_WEB_URL}/1on1s/${oneOnOne.ownerUserToken}/${oneOnOne.counterpartUserToken}`,
        'View in Flint',
      ),
    ]);

    const blocks: KnownBlock[] = builder.getBlocks();
    const email: IEmailTemplateParams = {
      subject: `1-on-1 with ${otherUser.name} today`,
      message: Mustache.render(
        `
      <p style="{{styles}}">
        ${message}
      </p>
      {{#agenda.length}}
        <p style="{{styles}}"><strong>Agenda</strong></p>
        <ul style="{{styles}} margin-top: 0;">
          {{#agenda}}
            {{#complete}}
              <li style="text-decoration: line-through;">{{text}}</li>
            {{/complete}}
            {{^complete}}
              <li>{{text}}</li>
            {{/complete}}
          {{/agenda}}
        </ul>
      {{/agenda.length}}
      {{#actionItems.length}}
        <p style="{{styles}}"><strong>Action Items</strong></p>
        <ul style="{{styles}} margin-top: 0;">
          {{#actionItems}}
            {{#complete}}
              <li style="text-decoration: line-through;">{{text}}</li>
            {{/complete}}
            {{^complete}}
              <li>{{text}}</li>
            {{/complete}}
          {{/actionItems}}
        </ul>
      {{/actionItems.length}}
      `,
        {
          agenda: agenda.map((item) => ({
            complete: !!item.completedDate,
            text: item.text,
          })),
          actionItems: actionItems.map((item) => ({
            complete: !!item.completedDate,
            text: item.text,
          })),
          styles: EmailCssStyles,
        },
      ),
    };
    return { slack: blocks, email };
  }
}

const EmailCssStyles =
  "margin-bottom:12px;Margin-bottom:12px;font-family:BlinkMacSystemFont,Segoe UI,Helvetica Neue,Arial,sans-serif,'Poppins';line-height:21px;font-weight:400;font-style:normal;font-size:16px;text-decoration:none;text-transform:none;letter-spacing:-0.64px;direction:ltr;color:#333333;text-align:left;mso-line-height-rule:exactly;mso-text-raise:2px;";
