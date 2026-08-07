import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { UsersService } from '@backend/users/users.service';
import {
  BadRequestException,
  Body,
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { INotification } from '@shared/notitifications';
import {
  ISearchResults,
  OrganizationToken,
  UserRole,
  UserToken,
} from '@shared/types';
import { uniq } from 'lodash';

import { NotificationsService } from './notifications.service';

@Controller('notifications')
@UseGuards(RolesGuard)
@Roles(UserRole.SUPER, UserRole.OPERATIONS)
export class NotificationsController {
  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly usersService: UsersService,
  ) {}

  @Post('/search')
  async searchNotifications(
    @Body('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Body('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
    @Body('organizationToken') organizationToken?: OrganizationToken,
    @Body('userToken') userToken?: UserToken,
  ): Promise<ISearchResults<INotification>> {
    if (!userToken && !organizationToken) {
      throw new BadRequestException();
    }

    const [notifications, total] = await this.notificationsService.findAndCount(
      {
        where: { organizationToken, userToken },
        order: { createdDate: 'DESC' },
        take: limit,
        skip,
      },
    );
    const userTokens = uniq(notifications.map((result) => result.userToken));
    const userMap = await this.usersService.createUserMap(userTokens);

    return {
      results: notifications,
      total,
      userMap,
    };
  }

  @Get('users/:userToken')
  async getUserNotifications(
    @Param('userToken') userToken: UserToken,
  ): Promise<ISearchResults<INotification>> {
    const results = await this.notificationsService.find({
      where: { userToken },
      order: { createdDate: 'DESC' },
      take: 30,
    });
    const userTokens = uniq(results.map((result) => result.userToken));
    const userMap = await this.usersService.createUserMap(userTokens);

    return {
      results,
      total: results.length,
      userMap,
    };
  }

  @Post('templates')
  addTemplate(@Body('type') type: string, @Body('blocks') blocks: string) {
    return this.notificationsService.insertTemplate({ type, blocks });
  }

  @Get('templates')
  listTemplates() {
    return this.notificationsService.listTemplates();
  }

  @Get('templates/:notificationTemplateToken')
  getTemplate(
    @Param('notificationTemplateToken') notificationTemplateToken: string,
  ) {
    return this.notificationsService.getTemplateByToken(
      notificationTemplateToken,
    );
  }

  @Patch('templates/:notificationTemplateToken')
  updateTemplate(
    @Param('notificationTemplateToken') notificationTemplateToken: string,
    @Body('type') type: string,
    @Body('blocks') blocks: string,
  ) {
    return this.notificationsService.updateTemplate(notificationTemplateToken, {
      type,
      blocks,
    });
  }

  @Delete('templates/:notificationTemplateToken')
  deleteTemplate(
    @Param('notificationTemplateToken') notificationTemplateToken: string,
  ) {
    return this.notificationsService.deleteTemplate(notificationTemplateToken);
  }

  @Post('sandbox-invite')
  async sendSandboxInvite(
    @Body('userToken') userToken: UserToken,
    @Body('email') email: string,
    @Body('name') name: string,
  ) {
    const loginToken = await this.usersService.createLoginToken(userToken);
    const buttonLink = `${process.env.FLINT_SANDBOX_WEB_URL}/api/auth/sandbox/login?token=${loginToken}`;
    const notification = await this.notificationsService.sendExternalEmail(
      { name, email },
      {
        subject: 'Your Flint preview is ready',
        buttonLink,
        buttonText: 'Open Preview',
        title: 'Preview Flint',
        message:
          "You've been invited to preview Flint! We've created a sandbox just for you. Click the button below to sign into a fictious organization on Flint and see what it's all about.",
      },
    );
    return notification;
  }
}
