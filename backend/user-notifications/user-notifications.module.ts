import { EmailModule } from '@backend/email/email.module';
import { SlackNotificationsModule } from '@backend/slack/notifications/slack_notifications.module';
import { Module } from '@nestjs/common';

import { UserNotificationsService } from './user-notifications.service';

@Module({
  imports: [SlackNotificationsModule, EmailModule],
  providers: [UserNotificationsService],
  exports: [UserNotificationsService],
})
export class UserNotificationsModule {}
