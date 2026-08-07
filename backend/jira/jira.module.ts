import { OrganizationsModule } from '@backend/organizations/organizations.module';
import { SlackNotificationsModule } from '@backend/slack/notifications/slack_notifications.module';
import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { StateVerifier } from './StateVerifier';
import { JiraClientModule } from './client/jira-client.module';
import { JiraAccess } from './jira-access.entity';
import { JiraAccessService } from './jira-access.service';
import { JiraController } from './jira.controller';

@Module({
  imports: [
    HttpModule,
    TypeOrmModule.forFeature([JiraAccess]),
    JiraClientModule,
    OrganizationsModule,
    SlackNotificationsModule,
  ],
  providers: [StateVerifier, JiraAccessService],
  exports: [],
  controllers: [JiraController],
})
export class JiraModule {}
