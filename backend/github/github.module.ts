import { OrganizationsModule } from '@backend/organizations/organizations.module';
import { SlackNotificationsModule } from '@backend/slack/notifications/slack_notifications.module';
import { UsersModule } from '@backend/users/users.module';
import { CacheModule } from '@nestjs/cache-manager';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { GithubController } from './github.controller';
import { GithubService } from './github.service';
import { GithubPull } from './github_pull.entity';

@Module({
  providers: [GithubService],
  controllers: [GithubController],
  imports: [
    UsersModule,
    TypeOrmModule.forFeature([GithubPull]),
    OrganizationsModule,
    CacheModule.register(),
    SlackNotificationsModule,
  ],
  exports: [GithubService],
})
export class GithubModule {}
