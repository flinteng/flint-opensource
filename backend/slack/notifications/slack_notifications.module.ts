import { NotificationsModule } from '@backend/notifications/notifications.module';
import { OrganizationsModule } from '@backend/organizations/organizations.module';
import { UsersModule } from '@backend/users/users.module';
import { Module, forwardRef } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { SlackModule } from '../slack.module';
import { InternalNotificationWorker } from './InternalNotificationWorker';
import { SlackNotificationsService } from './slack_notifications.service';

@Module({
  imports: [
    forwardRef(() => SlackModule),
    ConfigModule,
    UsersModule,
    NotificationsModule,
    OrganizationsModule,
  ],
  providers: [SlackNotificationsService, InternalNotificationWorker],
  exports: [SlackNotificationsService],
  controllers: [],
})
export class SlackNotificationsModule {}
