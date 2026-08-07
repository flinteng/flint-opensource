import { DEFAULT_TIMEZONE } from '@backend/common/scheduling';
import { ScheduledJob } from '@backend/scheduler/ScheduledJob';
import { SlackNotificationsService } from '@backend/slack/notifications/slack_notifications.service';
import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import axios from 'axios';
import { addMinutes } from 'date-fns';
import { LessThanOrEqual, Repository } from 'typeorm';

import {
  CreateAccessTokenResponse,
  JIRA_CLOUD_AUTH_BASE_URL,
  updatedAccess,
} from '../jira';
import { JiraAccess } from '../jira-access.entity';

const EARLY_REFRESH_GRACE_PERIOD_MINUTES = 2;

@Injectable()
export class JiraRefreshService {
  private readonly logger = new Logger(JiraRefreshService.name);

  constructor(
    @InjectRepository(JiraAccess)
    private readonly repository: Repository<JiraAccess>,
    private readonly httpService: HttpService,
    private readonly slackNotificationsService: SlackNotificationsService,
  ) {}

  @ScheduledJob({
    cron: '*/1 * * * *',
    tz: DEFAULT_TIMEZONE,
  })
  async refreshAccessTokens() {
    const expiringAccesses = await this.repository.find({
      where: {
        accessTokenExpiresAt: LessThanOrEqual(
          addMinutes(new Date(), EARLY_REFRESH_GRACE_PERIOD_MINUTES),
        ),
      },
    });

    for (const access of expiringAccesses) {
      await this.refreshAccess(access);
    }
  }

  private async refreshAccess(access: JiraAccess) {
    let response: CreateAccessTokenResponse | null = null;
    const now = new Date();
    try {
      response = await this.refreshAccessToken(access.rawRefreshToken);
    } catch (error) {
      if (!axios.isAxiosError<RefreshAccessTokenError>(error)) {
        throw error;
      }
      if (!error.status || error.status >= 500 || error.status < 400) {
        response = await this.refreshAccessToken(access.rawRefreshToken);
      } else if (error.response.data.error === 'invalid_grant') {
        await this.slackNotificationsService.sendInternalNotification(
          `🚨 Failed to refresh jira for ${access.organizationToken} due to an invalid_grant`,
        );
      }
    }
    if (!response) {
      this.logger.log(`Failed to refresh jira for ${access.organizationToken}`);
      await this.slackNotificationsService.sendInternalNotification(
        `🚨 Failed to refresh jira for ${access.organizationToken}`,
      );
      return;
    }

    const updated = updatedAccess({
      now,
      organizationToken: access.organizationToken,
      access,
      response,
    });

    await this.repository.save(updated);
  }

  private async refreshAccessToken(
    refreshToken: string,
  ): Promise<CreateAccessTokenResponse | null> {
    const request: RefreshAccessTokenRequest = {
      grant_type: 'refresh_token',
      client_id: process.env.JIRA_CLIENT_ID,
      client_secret: process.env.JIRA_CLIENT_SECRET,
      refresh_token: refreshToken,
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

interface RefreshAccessTokenError {
  error: 'invalid_grant' | string;
  error_description: string;
}

interface RefreshAccessTokenRequest {
  grant_type: 'refresh_token';
  client_id: string;
  client_secret: string;
  refresh_token: string;
}
