import { SlackNotificationsModule } from '@backend/slack/notifications/slack_notifications.module';
import { SurveysModule } from '@backend/surveys/surveys.module';
import { UsersModule } from '@backend/users/users.module';
import { Module } from '@nestjs/common';

import { MessagesController } from './messages.controller';
import { MessagesService } from './messages.service';

@Module({
  imports: [UsersModule, SlackNotificationsModule, SurveysModule],
  providers: [MessagesService],
  exports: [],
  controllers: [MessagesController],
})
export class MessagesModule {}
