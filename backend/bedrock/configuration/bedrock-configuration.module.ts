import { JiraClientModule } from '@backend/jira/client/jira-client.module';
import { JobQueuesModule } from '@backend/job_queues/job_queues.module';
import { SlackNotificationsModule } from '@backend/slack/notifications/slack_notifications.module';
import { SlackModule } from '@backend/slack/slack.module';
import { UsersModule } from '@backend/users/users.module';
import { CacheModule } from '@nestjs/cache-manager';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { BedrockChannelsModule } from '../channels/bedrock-channels.module';
import { BedrockMessagesModule } from '../messages/bedrock-messages.module';
import { WorkIdentifier } from './WorkIdentifier';
import { BedrockBatch } from './bedrock-batch.entity';
import { BedrockConfigDebugRun } from './bedrock-config-debug-run.entity';
import { BedrockConfigurationController } from './bedrock-configuration.controller';
import { BedrockConfiguration } from './bedrock-configuration.entity';
import { BedrockConfigurationService } from './bedrock-configuration.service';
import { BedrockEnrollment } from './bedrock-enrollment.entity';
import { BedrockRun } from './bedrock-run.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      BedrockConfiguration,
      BedrockEnrollment,
      BedrockBatch,
      BedrockRun,
      BedrockConfigDebugRun,
    ]),
    UsersModule,
    JobQueuesModule,
    CacheModule.register(),
    SlackModule,
    SlackNotificationsModule,
    BedrockChannelsModule,
    BedrockMessagesModule,
    JiraClientModule,
  ],
  providers: [BedrockConfigurationService, WorkIdentifier],
  exports: [BedrockConfigurationService],
  controllers: [BedrockConfigurationController],
})
export class BedrockConfigurationModule {}
