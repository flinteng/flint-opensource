import { OrganizationsModule } from '@backend/organizations/organizations.module';
import { SlackNotificationsModule } from '@backend/slack/notifications/slack_notifications.module';
import { SlackModule } from '@backend/slack/slack.module';
import { TeamModule } from '@backend/team/team.module';
import { UsersModule } from '@backend/users/users.module';
import { WorkdayModule } from '@backend/workday/workday.module';
import { Module, forwardRef } from '@nestjs/common';

import { SynchronizeUsersWorker } from './SynchronizeUsersWorker';
import { SlackFetcher } from './slack_fetcher';
import { UserSyncingController } from './user_syncing.controller';
import { UserSyncingService } from './user_syncing.service';

@Module({
  imports: [
    OrganizationsModule,
    UsersModule,
    forwardRef(() => SlackModule),
    forwardRef(() => SlackNotificationsModule),
    WorkdayModule,
    forwardRef(() => TeamModule),
  ],
  providers: [SynchronizeUsersWorker, UserSyncingService, SlackFetcher],
  controllers: [UserSyncingController],
})
export class UserSyncingModule {}
