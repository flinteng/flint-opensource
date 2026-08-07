import { CustomerUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { ICustomerUserSnapshot } from '@backend/auth/session_user';
import { ParseTokenPipe } from '@backend/common/generateToken';
import { redirect } from '@backend/common/redirect';
import { Organization } from '@backend/organizations/organization.entity';
import { Controller, Get, Param, Query, Res, UseGuards } from '@nestjs/common';
import { GetJiraAccessResponse, IAccessibleResource } from '@shared/jira';
import {
  CUSTOMER_ADMIN_ROLES,
  FLINT_INTERNAL_USER_ROLES,
  OrganizationToken,
} from '@shared/types';
import { Response } from 'express';

import { JiraClient } from './client/JiraClient';
import { JiraAccessService } from './jira-access.service';

@Controller('jira')
@UseGuards(RolesGuard)
export class JiraController {
  constructor(
    private readonly jiraService: JiraAccessService,
    private readonly jiraClient: JiraClient,
  ) {}

  @Get('install')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async jiraInstallUrl(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
  ): Promise<{
    url: string;
  }> {
    return await this.jiraService.generateInstallUrl(currentUser);
  }

  @Get('oauth/callback')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async oauthCallback(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
    @Query('state') state: string,
    @Query('code') code: string,
    @Res() res: Response,
  ) {
    await this.jiraService.handleOAuthCallback(currentUser, state, code);

    redirect(res, '/admin/scribe');
  }

  @Get('access')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async jiraAccess(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
  ): Promise<GetJiraAccessResponse> {
    return await this.jiraService.getJiraAccessResponse(
      currentUser.organizationToken,
    );
  }

  @Get('organizations/:organizationToken/access')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async internalJiraAccess(
    @Param('organizationToken', ParseTokenPipe(Organization))
    organizationToken: OrganizationToken,
  ): Promise<GetJiraAccessResponse> {
    return await this.jiraService.getJiraAccessResponse(organizationToken);
  }

  @Get('organizations/:organizationToken/linked-sites')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async internalLinkedSites(
    @Param('organizationToken', ParseTokenPipe(Organization))
    organizationToken: OrganizationToken,
  ): Promise<IAccessibleResource[]> {
    return await this.jiraClient.fetchJiraSites(organizationToken);
  }
}
