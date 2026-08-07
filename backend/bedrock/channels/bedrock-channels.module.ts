import { SlackModule } from '@backend/slack/slack.module';
import { BullModule } from '@nestjs/bull';
import { CacheModule } from '@nestjs/cache-manager';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ChannelFetcher } from './ChannelFetcher';
import {
  RefreshBedrockChannelsQueueName,
  RefreshBedrockChannelsScheduler,
} from './RefreshBedrockChannelsScheduler';
import { RefreshBedrockChannelsWorker } from './RefreshBedrockChannelsWorker';
import { BedrockChannelInfo } from './bedrock-channel-info.entity';

@Module({
  imports: [
    CacheModule.register(),
    TypeOrmModule.forFeature([BedrockChannelInfo]),
    SlackModule,
    BullModule.registerQueue({
      name: RefreshBedrockChannelsQueueName,
    }),
  ],
  providers: [
    ChannelFetcher,
    RefreshBedrockChannelsScheduler,
    RefreshBedrockChannelsWorker,
  ],
  exports: [ChannelFetcher],
})
export class BedrockChannelsModule {}
