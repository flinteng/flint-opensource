import { CurrentUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { ISessionUserSnapshot } from '@backend/auth/session_user';
import { redirect } from '@backend/common/redirect';
import { FeaturesService } from '@backend/features/features.service';
import { SynchronizeUsersScheduler } from '@backend/job_queues/SynchronizeUsersScheduler';
import { NotificationsService } from '@backend/notifications/notifications.service';
import { OrganizationsService } from '@backend/organizations/organizations.service';
import { internalMetaLinks } from '@backend/slack/internalMetaLinks';
import { UsersService } from '@backend/users/users.service';
import {
  BadRequestException,
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  Get,
  Logger,
  Param,
  Post,
  Put,
  Req,
  Res,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { Feature } from '@shared/features';
import { INotification } from '@shared/notitifications';
import { GetSlackAccessResponse } from '@shared/slack';
import {
  CUSTOMER_ADMIN_ROLES,
  FLINT_INTERNAL_USER_ROLES,
  OrganizationToken,
  UserRole,
  UserToken,
  isOrganizationToken,
} from '@shared/types';
import { KnownBlock } from '@slack/types';
import { Request, Response } from 'express';
import { TemplateExecutor, mapKeys, template } from 'lodash';

import { SlackNotificationsService } from './notifications/slack_notifications.service';
import { SlackAccessService } from './slack_access.service';

@Controller('slack')
@UseInterceptors(ClassSerializerInterceptor)
@UseGuards(RolesGuard)
@Roles(...FLINT_INTERNAL_USER_ROLES, ...CUSTOMER_ADMIN_ROLES)
export class SlackController {
  private readonly logger = new Logger(SlackController.name);

  constructor(
    private readonly slackAccessService: SlackAccessService,
    private readonly slackNotificationsService: SlackNotificationsService,
    private readonly usersService: UsersService,
    private readonly notificationsService: NotificationsService,
    private readonly organizationsService: OrganizationsService,
    private readonly featuresService: FeaturesService,
    private readonly synchronizeUsersProducer: SynchronizeUsersScheduler,
  ) {}

  @Get('install')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async getInstallUrl(@CurrentUser() currentUser: ISessionUserSnapshot) {
    this.logger.log(
      `Generating slack install url for ${currentUser.organizationToken}`,
    );
    const slackAccess = await this.slackAccessService.getSlackAccess(
      currentUser.organizationToken,
    );
    const installUrl = await this.slackAccessService.generateInstallUrl(
      currentUser.organizationToken,
    );
    const user = slackAccess?.userToken
      ? await this.usersService.getByToken(slackAccess.userToken)
      : null;
    return {
      url: installUrl,
      access: slackAccess,
      user,
    };
  }

  @Delete(':organizationToken/install')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER)
  async removeInstall(
    @Param('organizationToken') organizationToken: OrganizationToken,
  ) {
    if (!organizationToken || !isOrganizationToken(organizationToken)) {
      return;
    }
    await this.slackAccessService.delete(organizationToken);
  }

  @Get('oauth/callback')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async oauthCallback(
    @Req() req: Request,
    @Res() res: Response,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    const { code, state } = req.query;
    this.logger.log(`Received oauth callback for ${state as any}`);
    if (currentUser.organizationToken !== state) {
      throw new BadRequestException();
    }

    await this.slackAccessService.handleOAuthCallback(
      code as string,
      currentUser,
    );
    const shouldSkipSync = await this.featuresService.booleanValue(
      Feature.SKIP_INITIAL_SLACK_SYNC,
      currentUser.organizationToken,
    );
    if (!shouldSkipSync) {
      await this.synchronizeUsersProducer.addJob({
        organizationToken: currentUser.organizationToken,
      });
    }
    const organization = await this.organizationsService.getByToken(
      currentUser.organizationToken,
    );
    const links = internalMetaLinks({
      user: currentUser,
      organization,
    });
    this.slackNotificationsService.sendInternalNotification(
      `🎉 Slack installed [${links}]`,
    );
    if (organization.activationDate) {
      redirect(res, '/admin/slack');
    } else {
      redirect(res, '/slack/install/success');
    }
  }

  @Get('/test')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async testSlackAccess(@CurrentUser() currentUser: ISessionUserSnapshot) {
    const testResponse = await this.slackAccessService.testAccess(
      currentUser.organizationToken,
    );
    if (testResponse.ok && currentUser.slackId) {
      await this.slackNotificationsService.sendMessage(
        {
          channel: currentUser.slackId,
          text: '✅ Slack test successful.',
        },
        currentUser.organizationToken,
      );
    }

    return testResponse;
  }

  @Put('/:organizationToken/test')
  @UseGuards(RolesGuard)
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  testOrganizationSlackAccess(
    @Param('organizationToken') organizationToken: OrganizationToken,
  ) {
    return this.slackAccessService.testAccess(organizationToken);
  }

  @Get(':organizationToken/access')
  @UseGuards(RolesGuard)
  @Roles(...FLINT_INTERNAL_USER_ROLES, ...CUSTOMER_ADMIN_ROLES)
  async getSlackAccess(
    @Param('organizationToken') organizationToken: OrganizationToken,
  ): Promise<GetSlackAccessResponse> {
    const access = await this.slackAccessService.getSlackAccess(
      organizationToken,
    );
    return {
      slackAccess: access,
    };
  }

  @Post('send-preview')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER)
  async sendNotificationTemplatePreview(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Body('blocks')
    blocks?: string,
    @Body('placeholderValues')
    placeholderValues?: Record<string, string>,
    @Body('notificationTemplateToken')
    notificationTemplateToken?: string,
    @Body('userToken')
    userToken?: UserToken,
  ) {
    let user = currentUser;
    if (userToken) {
      user = await this.usersService.getByToken(userToken);
    }

    let blocksTemplate: TemplateExecutor;
    if (blocks) {
      blocksTemplate = template(blocks);
    } else if (notificationTemplateToken) {
      const notificationTemplate =
        await this.notificationsService.getTemplateByToken(
          notificationTemplateToken,
        );
      blocksTemplate = template(notificationTemplate.blocks);
    } else {
      throw new BadRequestException();
    }
    const templateValues = mapKeys(placeholderValues, (_value, key) =>
      key.slice(2, -1),
    );
    const blocksJson = blocksTemplate({
      ...(templateValues ?? {}),
      name: user.name,
      flintUrl: process.env.FLINT_WEB_URL,
    });
    const parsedBlocks = JSON.parse(blocksJson) as KnownBlock[];
    await this.slackNotificationsService.sendInternalPreview(parsedBlocks);
  }

  @Post('send-notification')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER)
  async sendNotificationTemplate(
    @Body('notificationTemplateToken')
    notificationTemplateToken?: string,
    @Body('userToken')
    userToken?: UserToken,
    @Body('placeholderValues')
    placeholderValues?: Record<string, string>,
  ) {
    const user = await this.usersService.getByToken(userToken);
    const notificationTemplate =
      await this.notificationsService.getTemplateByToken(
        notificationTemplateToken,
      );
    await this.slackNotificationsService.sendTrackedMessageToUser(
      user,
      notificationTemplate,
      placeholderValues,
    );
  }

  @Post('notifications/:notificationToken/resend')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER)
  resendNotification(
    @Param('notificationToken') notificationToken: INotification['token'],
  ) {
    return this.slackNotificationsService.resendNotification(notificationToken);
  }
}
