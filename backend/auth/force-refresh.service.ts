import { EventsService } from '@backend/events/events.service';
import { FeaturesService } from '@backend/features/features.service';
import { SlackNotificationsService } from '@backend/slack/notifications/slack_notifications.service';
import { Injectable, Logger } from '@nestjs/common';
import { IBuildInfo } from '@shared/app';
import { createForceReloadEvent } from '@shared/events';
import { Feature } from '@shared/features';
import { addDays } from 'date-fns';
import { createClient } from 'redis';

import { ISessionUserSnapshot } from './session_user';

const BUILD_EXPIRY_OVERRIDE = 'BUILD_EXPIRY_OVERRIDE';
const LATEST_REACT_BUILD_TIMESTAMP = 'LATEST_REACT_BUILD_TIMESTAMP';
const LATEST_REACT_BUILD_HASH = 'LATEST_REACT_BUILD_HASH';
const BUILD_EXPIRY_DAYS = 7;

@Injectable()
export class ForceRefreshService {
  private readonly logger = new Logger(ForceRefreshService.name);
  private redisClient: any;

  constructor(
    private readonly featuresService: FeaturesService,
    private readonly eventsService: EventsService,
    private readonly slackNotifications: SlackNotificationsService,
  ) {}

  async onModuleInit() {
    this.redisClient = createClient({
      url: `redis://${process.env.REDIS_HOST}:6379`,
    });
    this.redisClient.on('error', (err) => {
      this.logger.error(`Redis client error: ${err.message}`);
    });
    await this.redisClient.connect();
  }

  async onModuleDestroy() {
    await this.redisClient.disconnect();
  }

  async overrideBuildExpiry(expiry: number) {
    await this.slackNotifications.sendInternalNotification(
      `🚨 Forcing all browsers older than ${new Date(
        expiry,
      ).toISOString()} to refresh`,
    );
    await this.redisClient.set(BUILD_EXPIRY_OVERRIDE, `${expiry}`);
  }

  async getBuildInfo(): Promise<IBuildInfo> {
    const latestBuildTimestampString = await this.redisClient.get(
      LATEST_REACT_BUILD_TIMESTAMP,
    );
    const forceRefreshExpiryOverrideString = await this.redisClient.get(
      BUILD_EXPIRY_OVERRIDE,
    );
    const latestBuildTimestamp = latestBuildTimestampString
      ? parseInt(latestBuildTimestampString)
      : undefined;
    const forceRefreshExpiryOverride = forceRefreshExpiryOverrideString
      ? parseInt(forceRefreshExpiryOverrideString)
      : undefined;
    const forceRefreshExpiry = addDays(
      new Date(),
      -1 * BUILD_EXPIRY_DAYS,
    ).getTime();
    const latestBuildHash = await this.redisClient.get(LATEST_REACT_BUILD_HASH);
    return {
      latestBuildTimestamp,
      forceRefreshExpiryOverride,
      latestBuildHash,
      forceRefreshExpiry,
    };
  }

  async checkNeedsRefresh(
    buildtime: number,
    buildhash: string,
    currentUser?: ISessionUserSnapshot,
  ) {
    const {
      latestBuildHash,
      latestBuildTimestamp,
      forceRefreshExpiry,
      forceRefreshExpiryOverride,
    } = await this.getBuildInfo();
    // if no latest build details present, record them
    if (!latestBuildHash || !latestBuildTimestamp) {
      this.logger.log(`Setting first latest build [${buildhash}@${buildtime}]`);
      await this.redisClient.set(LATEST_REACT_BUILD_HASH, buildhash);
      await this.redisClient.set(LATEST_REACT_BUILD_TIMESTAMP, `${buildtime}`);
      return false;
    }

    const forceRefreshEnabled = currentUser?.organizationToken
      ? await this.featuresService.booleanValue(
          Feature.FORCE_REFRESH,
          currentUser.organizationToken,
        )
      : false;
    if (!forceRefreshEnabled) {
      return false;
    }

    // current build is the known latest
    if (buildhash === latestBuildHash) {
      return false;
    }

    // if current build is newer than known latest, record it
    if (buildtime > latestBuildTimestamp) {
      this.logger.log(`Found new latest build [${buildhash}@${buildtime}]`);
      await this.redisClient.set(LATEST_REACT_BUILD_HASH, buildhash);
      await this.redisClient.set(LATEST_REACT_BUILD_TIMESTAMP, `${buildtime}`);
      return false;
    }

    const needsRefresh =
      buildtime < forceRefreshExpiry ||
      buildtime < (forceRefreshExpiryOverride ?? 0);
    if (needsRefresh) {
      this.logger.log(`Forcing refresh for ${currentUser.token}`);
      await this.eventsService.record(
        createForceReloadEvent(
          currentUser.organizationToken,
          currentUser.token,
        ),
      );
    }

    return needsRefresh;
  }
}
