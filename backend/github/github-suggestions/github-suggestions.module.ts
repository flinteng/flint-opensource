import { ImpactsModule } from '@backend/impacts/impacts.module';
import { OpenaiModule } from '@backend/openai/openai.module';
import { OrganizationsModule } from '@backend/organizations/organizations.module';
import { SlackNotificationsModule } from '@backend/slack/notifications/slack_notifications.module';
import { UsersModule } from '@backend/users/users.module';
import { BullModule } from '@nestjs/bull';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { GithubModule } from '../github.module';
import { GithubPull } from '../github_pull.entity';
import {
  PullRequestSuggestedEntry,
  PullRequestSuggestedEntryQueueName,
} from './PullRequestSuggestedEntry';
import { GithubSuggestionsController } from './github-suggestions.controller';
import { SelectPullRequestsSlackController } from './select_pull_requests.slack';

@Module({
  imports: [
    OrganizationsModule,
    ConfigModule,
    UsersModule,
    TypeOrmModule.forFeature([GithubPull]),
    ImpactsModule,
    BullModule.registerQueue({
      name: PullRequestSuggestedEntryQueueName,
    }),
    OpenaiModule,
    GithubModule,
    SlackNotificationsModule,
  ],
  providers: [PullRequestSuggestedEntry, SelectPullRequestsSlackController],
  exports: [],
  controllers: [GithubSuggestionsController],
})
export class GithubSuggestionsModule {}
