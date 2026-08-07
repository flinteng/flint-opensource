import { CurrentUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { ISessionUserSnapshot } from '@backend/auth/session_user';
import { NoClientGeneration } from '@backend/common/NoClientGeneration.decorator';
import { redirect } from '@backend/common/redirect';
import { OrganizationsService } from '@backend/organizations/organizations.service';
import { internalMetaLinks } from '@backend/slack/internalMetaLinks';
import { SlackNotificationsService } from '@backend/slack/notifications/slack_notifications.service';
import { UsersService } from '@backend/users/users.service';
import { CacheInterceptor, CacheTTL } from '@nestjs/cache-manager';
import {
  BadRequestException,
  Body,
  Controller,
  DefaultValuePipe,
  Get,
  Param,
  ParseBoolPipe,
  ParseIntPipe,
  Post,
  Query,
  Res,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { createUserMap } from '@shared/createUserTokenNameMap';
import { IGithubPull } from '@shared/github';
import {
  CUSTOMER_ADMIN_ROLES,
  CUSTOMER_USER_ROLES,
  ISearchResults,
  OrganizationToken,
  UserMapItem,
  UserRole,
} from '@shared/types';
import { Response } from 'express';
import { uniq } from 'lodash';
import { ILike, IsNull, Not } from 'typeorm';

import { GithubEventAction, GithubWebhookEvent } from './GithubWebhookEvent';
import { GithubService } from './github.service';

@Controller('github')
export class GithubController {
  constructor(
    private readonly githubService: GithubService,
    private readonly organizationsService: OrganizationsService,
    private readonly usersService: UsersService,
    private readonly slackNotificationsService: SlackNotificationsService,
  ) {}

  /**
   * Webhook handler for all configured Github webhook events
   */
  @Post('webhook')
  @NoClientGeneration()
  handleWebhook(@Body() body: GithubWebhookEvent) {
    if (body.action === GithubEventAction.CLOSED) {
      this.githubService.handleClosedWebhookEvent(body);
    }
  }

  /**
   * This endpoint is the setup url to be configured for the Flint Github app:
   * https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/about-the-setup-url
   */
  @Get('install/new')
  async newInstallation(
    @Res() res: Response,
    @Query('installation_id', ParseIntPipe) installationId: number,
    @CurrentUser() currentUser?: ISessionUserSnapshot,
  ) {
    if (CUSTOMER_ADMIN_ROLES.includes(currentUser?.role)) {
      const organization = await this.organizationsService.update(
        currentUser.organizationToken,
        {
          githubInstallationId: installationId,
        },
      );
      redirect(res, '/admin/github');
      this.slackNotificationsService.sendInternalNotification(
        `🚨 New installation of Flint App on Github: [${internalMetaLinks({
          organization,
        })}, ${installationId}]`,
      );
    } else {
      redirect(res, '/auth/login');
      this.slackNotificationsService.sendInternalNotification(
        `🚨 New installation of Flint App on Github by a logged out user: [${installationId}]`,
      );
    }
  }

  @Get('installation')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  getInstallation(@CurrentUser() currentUser: ISessionUserSnapshot) {
    return this.githubService.getOrganizationInstallation(
      currentUser.organizationToken,
    );
  }

  @Get(':organizationToken/installation')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER)
  getOrganizationInstallation(
    @Param('organizationToken') organizationToken: OrganizationToken,
  ) {
    return this.githubService.getOrganizationInstallation(organizationToken);
  }

  /**
   * Used by client side SelectPullRequests component to find users
   */
  @Get('select/search')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  selectPullRequestSearch(
    @Query('limit', ParseIntPipe) take: number,
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Query('query') query?: string,
  ) {
    return this.githubService.find({
      where: {
        title: query ? ILike(`%${query}%`) : undefined,
        userLogin: currentUser.githubLogin,
      },
      take,
      order: {
        mergedDate: 'DESC',
      },
    });
  }

  @Post('/pulls/seed')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER)
  seedPullRequests(
    @Body('mergedDate') mergedDateString: string,
    @Body('organizationToken') organizationToken?: OrganizationToken,
  ) {
    if (!mergedDateString) {
      throw new BadRequestException();
    }

    const mergedDate = new Date(mergedDateString);
    return this.githubService.seedPullRequests(organizationToken, mergedDate);
  }

  @Post('/pulls/search')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER)
  async searchPullRequests(
    @Body('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Body('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
    @Body('organizationToken') organizationToken?: OrganizationToken,
  ): Promise<ISearchResults<IGithubPull>> {
    if (!organizationToken) {
      throw new BadRequestException();
    }

    const organization = await this.organizationsService.getByToken(
      organizationToken,
    );

    if (!organization?.githubInstallationId) {
      return { results: [], total: 0, userMap: {} };
    }

    const [githubPulls, total] = await this.githubService.findAndCount({
      where: { installationId: organization.githubInstallationId },
      order: { mergedDate: 'DESC' },
      take: limit,
      skip,
    });
    const userLogins = uniq(
      githubPulls.map((githubPull) => githubPull.userLogin),
    );
    const users = await this.usersService.findUsersFromGithub(
      organizationToken,
      [],
      userLogins,
    );

    return {
      results: githubPulls,
      total,
      userMap: createUserMap(users),
    };
  }

  @Get('/:organizationToken/members')
  @UseInterceptors(CacheInterceptor)
  @CacheTTL(1800)
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER, ...CUSTOMER_ADMIN_ROLES)
  listMembers(
    @Param('organizationToken') organizationToken: OrganizationToken,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    const memberOrganizationToken = CUSTOMER_ADMIN_ROLES.includes(
      currentUser.role,
    )
      ? currentUser.organizationToken
      : organizationToken;
    if (!memberOrganizationToken) {
      throw new BadRequestException();
    }

    return this.githubService.listAllMembers(memberOrganizationToken);
  }

  @Post('/members/search')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER, ...CUSTOMER_ADMIN_ROLES)
  async searchMembers(
    @Body('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Body('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
    @Body('showAllUsers', new DefaultValuePipe(false), ParseBoolPipe)
    showAllUsers: boolean,
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Body('organizationToken') organizationToken?: OrganizationToken,
  ): Promise<ISearchResults<UserMapItem>> {
    const searchOrganizationToken = CUSTOMER_ADMIN_ROLES.includes(
      currentUser.role,
    )
      ? currentUser.organizationToken
      : organizationToken;
    if (!searchOrganizationToken) {
      throw new BadRequestException();
    }

    const organization = await this.organizationsService.getByToken(
      searchOrganizationToken,
    );

    if (!organization?.githubInstallationId) {
      return { results: [], total: 0, userMap: {} };
    }

    const [users, total] = await this.usersService.findAndCount({
      where: {
        organizationToken: organization.token,
        githubLogin: showAllUsers ? undefined : Not(IsNull()),
      },
      order: { name: 'ASC' },
      take: limit,
      skip,
    });

    return {
      results: users,
      total,
      userMap: createUserMap(users),
    };
  }
}
