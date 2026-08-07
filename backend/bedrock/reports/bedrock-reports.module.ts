import { JobQueuesModule } from '@backend/job_queues/job_queues.module';
import { SlackNotificationsModule } from '@backend/slack/notifications/slack_notifications.module';
import { SlackModule } from '@backend/slack/slack.module';
import { UsersModule } from '@backend/users/users.module';
import { Module } from '@nestjs/common';

import { BedrockReportPresenter } from './BedrockReportPresenter';
import { BedrockReportSender } from './BedrockReportSender';

@Module({
  imports: [
    SlackNotificationsModule,
    SlackModule,
    JobQueuesModule,
    UsersModule,
  ],
  providers: [BedrockReportPresenter, BedrockReportSender],
  exports: [BedrockReportSender, BedrockReportPresenter],
  controllers: [],
})
export class BedrockReportsModule {}
