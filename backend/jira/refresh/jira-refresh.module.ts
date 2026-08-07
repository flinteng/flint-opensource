import { SlackNotificationsModule } from '@backend/slack/notifications/slack_notifications.module';
import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JiraAccess } from '../jira-access.entity';
import { JiraRefreshService } from './jira-refresh.service';

@Module({
  imports: [
    HttpModule.register({
      timeout: 5000,
    }),
    TypeOrmModule.forFeature([JiraAccess]),
    SlackNotificationsModule,
  ],
  providers: [JiraRefreshService],
})
export class JiraRefreshModule {}
