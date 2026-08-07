import { FeaturesService } from '@backend/features/features.service';
import { hasSlackScope } from '@backend/slack/hasSlackScope';
import { SlackAccessService } from '@backend/slack/slack_access.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IBedrockChannel, IBedrockChannelInfo } from '@shared/bedrock';
import { Feature } from '@shared/features';
import { ISlackAccess, OrganizationToken } from '@shared/types';
import { WebClient } from '@slack/web-api';
import { Channel } from '@slack/web-api/dist/response/ConversationsListResponse';
import { sortBy } from 'lodash';
import { Repository } from 'typeorm';

import {
  RefreshBedrockChannelsJobData,
  RefreshBedrockChannelsScheduler,
} from './RefreshBedrockChannelsScheduler';
import { BedrockChannelInfo } from './bedrock-channel-info.entity';

type SlackChannelType = 'public_channel' | 'private_channel';
const PUBLIC_CHANNEL_TYPE: SlackChannelType = 'public_channel';
const PRIVATE_CHANNEL_TYPE: SlackChannelType = 'private_channel';

@Injectable()
export class ChannelFetcher {
  private readonly logger = new Logger(ChannelFetcher.name);

  constructor(
    @Inject(CACHE_MANAGER)
    private readonly cacheManager: Cache,
    private readonly slackAccessService: SlackAccessService,
    private readonly featuresService: FeaturesService,
    @InjectRepository(BedrockChannelInfo)
    private readonly repository: Repository<BedrockChannelInfo>,
    private readonly refreshBedrockChannelsScheduler: RefreshBedrockChannelsScheduler,
  ) {}

  async fetchAll(
    organizationToken: OrganizationToken,
  ): Promise<Record<string, IBedrockChannel>> {
    const useDatabase = await this.featuresService.booleanValue(
      Feature.BEDROCK_USE_DB_FOR_CHANNELS,
      organizationToken,
    );
    if (useDatabase) {
      const channelInfo = await this.getChannelInfo(organizationToken);
      return toRecord(channelInfo);
    }

    const cacheDisabled = await this.featuresService.booleanValue(
      Feature.DISABLE_BEDROCK_CHANNEL_CACHE,
      organizationToken,
    );
    const cacheKey = toKey(organizationToken);
    const cached = cacheDisabled
      ? await this.cacheManager.get<Record<string, IBedrockChannel>>(cacheKey)
      : null;
    if (cached) {
      return cached;
    }

    const result = await this.fetchChannelsFromSlack(organizationToken);

    await this.cacheManager.set(cacheKey, result, 60 * 1000);
    return result;
  }

  async getChannelInfo(
    organizationToken: OrganizationToken,
  ): Promise<IBedrockChannelInfo> {
    let channelInfo: IBedrockChannelInfo = await this.getOrCreateChannelInfo(
      organizationToken,
    );

    if (isFirstLoad(channelInfo)) {
      channelInfo = await this.refreshDatabaseCache(organizationToken);
    }

    return channelInfo;
  }

  async scheduleDatabaseRefresh(
    organizationToken: OrganizationToken,
    minAge: number,
  ) {
    const channelInfo = await this.getOrCreateChannelInfo(organizationToken);
    if (
      minAge > 0 &&
      channelInfo.lastUpdateScheduled &&
      new Date().getTime() - channelInfo.lastUpdateScheduled.getTime() < minAge
    ) {
      return;
    }
    channelInfo.lastUpdateScheduled = new Date();
    const data: RefreshBedrockChannelsJobData = {
      organizationToken,
    };
    await this.repository.save(channelInfo);

    await this.refreshBedrockChannelsScheduler.addJob(data);
  }

  async refreshDatabaseCache(
    organizationToken: OrganizationToken,
  ): Promise<IBedrockChannelInfo> {
    const channelInfo = await this.getOrCreateChannelInfo(organizationToken);

    if (!channelInfo.lastUpdateScheduled) {
      channelInfo.lastUpdateScheduled = new Date();
    }
    const channels = await this.fetchChannelsFromSlack(organizationToken);
    channelInfo.channels = sortBy(
      Object.values(channels).map((c) => ({
        id: c.id,
        name: c.name ?? '???',
      })),
      (channel) => channel.name,
    );

    channelInfo.lastUpdated = new Date();

    await this.repository.save(channelInfo);

    return await this.getOrCreateChannelInfo(organizationToken);
  }

  private async getOrCreateChannelInfo(organizationToken: OrganizationToken) {
    const existing = await this.repository.findOne({
      where: {
        organizationToken,
      },
    });
    if (existing) {
      return existing;
    }

    const token = BedrockChannelInfo.generateToken();
    await this.repository.save({
      token,
      organizationToken,
    });

    return await this.repository.findOne({
      where: {
        token,
        organizationToken,
      },
    });
  }

  private async fetchChannelsFromSlack(
    organizationToken: OrganizationToken,
  ): Promise<Record<string, IBedrockChannel>> {
    const slackAccess = await this.slackAccessService.getSlackAccess(
      organizationToken,
    );
    if (!slackAccess) {
      this.logger.log(
        `attempting to fetch channels for an organization ${organizationToken} that does not have slack installed`,
      );
      return {};
    }

    const includePublicChannels = hasPublicChannelAccess(slackAccess);
    const includePrivateChannels = hasPrivateChannelAccess(slackAccess);

    if (!includePublicChannels && !includePrivateChannels) {
      this.logger.log(
        `attempting to fetch channels for an organization ${organizationToken} that is missing public and private channel scopes`,
      );
      return {};
    }

    const client = await this.slackAccessService.getSlackClient(
      organizationToken,
      slackAccess,
    );

    const types = [
      ...(includePublicChannels ? [PUBLIC_CHANNEL_TYPE] : []),
      ...(includePrivateChannels ? [PRIVATE_CHANNEL_TYPE] : []),
    ];

    const channels = await fetchAllChannels(client, types);
    const result: Record<string, IBedrockChannel> = {};
    for (const channel of channels) {
      result[channel.id] = {
        id: channel.id,
        name: channel.name,
      };
    }

    return result;
  }
}

const toRecord = (
  info: IBedrockChannelInfo,
): Record<string, IBedrockChannel> => {
  if (!info.channels) {
    return {};
  }
  const result: Record<string, IBedrockChannel> = {};
  for (const channel of info.channels) {
    result[channel.id] = channel;
  }
  return result;
};

const isFirstLoad = (info: IBedrockChannelInfo): boolean => {
  return !info.lastUpdateScheduled;
};

const toKey = (organizationToken: OrganizationToken): string =>
  `${ChannelFetcher.name}-${organizationToken}`;

const fetchAllChannels = async (
  slack: WebClient,
  types: SlackChannelType[],
): Promise<Channel[]> => {
  const channels: Channel[] = [];
  let nextCursor: string | undefined;
  do {
    if (slack?.conversations == null) {
      break;
    }
    const response = await slack.conversations.list({
      exclude_archived: true,
      limit: 1000,
      cursor: nextCursor,
      types: types.join(','),
    });
    if (!response.ok) {
      throw new Error(`Failed to paginate slack channels: ${response.error}`);
    }
    nextCursor = response.response_metadata?.next_cursor;
    if (!response.channels) {
      throw new Error(
        `Expected channels on successful response but got: ${response.channels}`,
      );
    }
    channels.push(...response.channels);
  } while (nextCursor);

  return channels;
};

const hasPublicChannelAccess = (slackAccess: ISlackAccess): boolean =>
  hasSlackScope(slackAccess, 'channels:history') &&
  hasSlackScope(slackAccess, 'channels:read');

const hasPrivateChannelAccess = (slackAccess: ISlackAccess): boolean =>
  hasSlackScope(slackAccess, 'groups:history') &&
  hasSlackScope(slackAccess, 'groups:read');
