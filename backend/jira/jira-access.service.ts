import { ICustomerUserSnapshot } from '@backend/auth/session_user';
import { OrganizationsService } from '@backend/organizations/organizations.service';
import { internalMetaLinks } from '@backend/slack/internalMetaLinks';
import { SlackNotificationsService } from '@backend/slack/notifications/slack_notifications.service';
import { HttpService } from '@nestjs/axios';
import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { GetJiraAccessResponse } from '@shared/jira';
import { OrganizationToken } from '@shared/types';
import qs from 'qs';
import { Repository } from 'typeorm';

import { StateVerifier } from './StateVerifier';
import {
  CreateAccessTokenResponse,
  JIRA_CLOUD_AUTH_BASE_URL,
  updatedAccess,
} from './jira';
import { JiraAccess } from './jira-access.entity';

// Refresh tokens expire 365 days after being issued.
export const REFRESH_TOKEN_EXPIRATION_DAYS = 365;

@Injectable()
export class JiraAccessService {
  constructor(
    private readonly stateVerifier: StateVerifier,
    private readonly httpService: HttpService,
    @InjectRepository(JiraAccess)
    private readonly jiraAccess: Repository<JiraAccess>,
    private readonly organizationsService: OrganizationsService,
    private readonly slackNotificationsService: SlackNotificationsService,
  ) {}

  async generateInstallUrl(currentUser: ICustomerUserSnapshot) {
    const scopes = ['offline_access', 'read:jira-work', 'read:jira-user'];
    const query = qs.stringify({
      audience: 'api.atlassian.com',
      client_id: process.env.JIRA_CLIENT_ID,
      redirect_uri: process.env.JIRA_CALLBACK_URL,
      state: await this.stateVerifier.generateState(currentUser),
      response_type: 'code',
      prompt: 'consent',
      scope: scopes.join(' '),
    });
    const url = `${JIRA_CLOUD_AUTH_BASE_URL}/authorize?${query}`;

    return {
      url,
    };
  }

  async handleOAuthCallback(
    currentUser: ICustomerUserSnapshot,
    state: string,
    code: string,
  ): Promise<boolean> {
    const verified = await this.stateVerifier.verifyState(currentUser, state);
    if (!verified) {
      throw new BadRequestException();
    }

    const existingAccess = await this.jiraAccess.findOne({
      where: {
        organizationToken: currentUser.organizationToken,
      },
    });

    const now = new Date();
    const response = await this.createAccessToken(code);
    if (!response) {
      throw new BadRequestException();
    }

    const access = updatedAccess({
      now,
      userToken: currentUser.token,
      organizationToken: currentUser.organizationToken,
      access: existingAccess,
      response,
    });

    await this.jiraAccess.save(access);

    const organization = await this.organizationsService.getByToken(
      currentUser.organizationToken,
    );
    const links = internalMetaLinks({
      user: currentUser,
      organization,
    });
    this.slackNotificationsService.sendInternalNotification(
      `🎉 Jira installed [${links}]`,
    );

    return true;
  }

  async getJiraAccessResponse(
    organizationToken: OrganizationToken,
  ): Promise<GetJiraAccessResponse> {
    const existingAccess = await this.jiraAccess.findOne({
      where: {
        organizationToken,
      },
      relations: {
        linkedBy: true,
      },
    });

    if (!existingAccess) {
      return {};
    }

    return {
      link: {
        token: existingAccess.token,
        linkedAt: existingAccess.createdDate,
        linkedBy: existingAccess.linkedBy,
      },
    };
  }

  private async createAccessToken(
    code: string,
  ): Promise<CreateAccessTokenResponse | null> {
    const request: CreateAccessTokenRequest = {
      grant_type: 'authorization_code',
      client_id: process.env.JIRA_CLIENT_ID,
      client_secret: process.env.JIRA_CLIENT_SECRET,
      code,
      redirect_uri: process.env.JIRA_CALLBACK_URL,
    };
    const axios = this.httpService.axiosRef;
    try {
      const response = await axios.post<CreateAccessTokenResponse>(
        `${JIRA_CLOUD_AUTH_BASE_URL}/oauth/token`,
        request,
        {
          headers: {
            'Content-Type': 'application/json',
          },
        },
      );

      return response.data;
    } catch (error) {
      return null;
    }
  }
}

interface CreateAccessTokenRequest {
  grant_type: 'authorization_code';
  client_id: string;
  client_secret: string;
  code: string;
  redirect_uri: string;
}
