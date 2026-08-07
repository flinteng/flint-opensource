import { ISessionUserSnapshot } from '@backend/auth/session_user';
import { FeaturesService } from '@backend/features/features.service';
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Feature } from '@shared/features';
import { OrganizationToken } from '@shared/types';
import { InstallProvider } from '@slack/oauth';
import { OauthV2AccessResponse, WebClient } from '@slack/web-api';
import { Repository } from 'typeorm';

import { SlackAccess } from './slack_access.entity';

@Injectable()
export class SlackAccessService {
  private readonly logger = new Logger(SlackAccessService.name);
  public installer: InstallProvider;

  constructor(
    @InjectRepository(SlackAccess)
    private readonly repository: Repository<SlackAccess>,
    private readonly featuresService: FeaturesService,
  ) {}

  onModuleInit() {
    this.installer = new InstallProvider({
      clientId: process.env.SLACK_CLIENT_ID,
      clientSecret: process.env.SLACK_CLIENT_SECRET,
      stateSecret: process.env.SLACK_STATE_SECRET,
    });
  }

  async generateInstallUrl(organizationToken: OrganizationToken) {
    const redirectUri = process.env.SLACK_REDIRECT_URI;
    const bedrockEnabled = await this.featuresService.booleanValue(
      Feature.ENABLE_BEDROCK,
      organizationToken,
    );
    const allowPrivateChannels = bedrockEnabled
      ? await this.featuresService.booleanValue(
          Feature.ALLOW_BEDROCK_PRIVATE_CHANNELS,
          organizationToken,
        )
      : false;

    return await this.installer.generateInstallUrl(
      {
        scopes: [
          'im:write',
          'mpim:write',
          'channels:read',
          'chat:write',
          'chat:write.public',
          'users:read',
          'users:read.email',
          'commands',
          ...(bedrockEnabled ? ['channels:history', 'channels:join'] : []),
          ...(allowPrivateChannels ? ['groups:read', 'groups:history'] : []),
        ],
        redirectUri,
      },
      true,
      organizationToken,
    );
  }

  async getSlackAccess(organizationToken: OrganizationToken) {
    if (!organizationToken) {
      return null;
    }
    return await this.repository.findOne({
      where: { organizationToken },
    });
  }

  async getBySlackId(slackId: string): Promise<SlackAccess> {
    if (!slackId) {
      return null;
    }
    return await this.repository.findOne({
      where: { slackId },
    });
  }

  async getSlackClient(
    organizationToken: OrganizationToken,
    existingSlackAccess?: SlackAccess,
  ): Promise<WebClient | null> {
    const slackAccess =
      existingSlackAccess ?? (await this.getSlackAccess(organizationToken));
    if (!slackAccess?.accessToken) {
      this.logger.log(`${organizationToken} does not have slack configured`);
      return null;
    }
    return new WebClient(slackAccess.accessToken);
  }

  async getSlackClientByTeam(teamId: string): Promise<WebClient | null> {
    const access = await this.getBySlackId(teamId);
    return await this.getSlackClient(access.organizationToken, access);
  }

  async handleOAuthCallback(code: string, currentUser: ISessionUserSnapshot) {
    this.logger.log(`handleOAuthCallback()`);
    const client = new WebClient();
    const accessResponse = await client.oauth.v2.access({
      client_id: process.env.SLACK_CLIENT_ID,
      client_secret: process.env.SLACK_CLIENT_SECRET,
      code,
      redirect_uri: process.env.SLACK_REDIRECT_URI,
      grant_type: 'authorization_code',
    });
    this.logger.log(`${accessResponse.ok}`);
    this.logger.log(accessResponse.error);
    await this.addOrUpdateSlackAccess(accessResponse, currentUser);
  }

  private async addOrUpdateSlackAccess(
    accessResponse: OauthV2AccessResponse,
    user: ISessionUserSnapshot,
  ) {
    const slackAccess = await this.repository.findOne({
      where: { organizationToken: user.organizationToken },
    });
    const slackId = accessResponse.is_enterprise_install
      ? accessResponse.enterprise.id
      : accessResponse.team.id;
    const accessToken = accessResponse.access_token;
    const botUserId = accessResponse.bot_user_id;
    const scope = accessResponse.scope;
    const teamName = accessResponse.is_enterprise_install
      ? accessResponse.enterprise.name
      : accessResponse.team.name;
    if (!slackAccess) {
      this.logger.log(
        `Creating new slack access: ${slackId}, ${user.organizationToken}, ${user.token}`,
      );
      await this.repository.insert({
        token: SlackAccess.generateToken(),
        slackId,
        accessToken,
        organizationToken: user.organizationToken,
        botUserId,
        accessResponse: JSON.stringify(accessResponse),
        scope,
        teamName,
        userToken: user.token,
      });
    } else {
      this.logger.log(
        `Updating slack access: ${slackId}, ${user.organizationToken}, ${user.token}`,
      );
      slackAccess.accessToken = accessToken;
      slackAccess.slackId = slackId;
      slackAccess.botUserId = botUserId;
      slackAccess.accessResponse = JSON.stringify(accessResponse);
      slackAccess.scope = scope;
      slackAccess.teamName = teamName;
      slackAccess.userToken = user.token;
      await this.repository.save(slackAccess);
    }
  }

  async testAccess(organizationToken: OrganizationToken) {
    const slackAccess = await this.getSlackAccess(organizationToken);
    if (!slackAccess) {
      return { error: 'No slack access available', ok: false };
    }

    const webClient = new WebClient(slackAccess.accessToken);
    try {
      return await webClient.auth.test();
    } catch (error) {
      return {
        ok: false,
        error: error.message,
      };
    }
  }

  async delete(organizationToken: OrganizationToken) {
    return await this.repository.softDelete({ organizationToken });
  }
}
