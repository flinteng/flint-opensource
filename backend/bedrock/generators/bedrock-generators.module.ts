import { JobQueuesModule } from '@backend/job_queues/job_queues.module';
import { OrganizationsModule } from '@backend/organizations/organizations.module';
import { SlackNotificationsModule } from '@backend/slack/notifications/slack_notifications.module';
import { SlackModule } from '@backend/slack/slack.module';
import { UsersModule } from '@backend/users/users.module';
import { Module } from '@nestjs/common';

import { BedrockChannelsModule } from '../channels/bedrock-channels.module';
import { BedrockReportsModule } from '../reports/bedrock-reports.module';
import { BasicWorkReportGenerator } from './BasicWorkReportGenerator';
import { ExplicitUserIdWorkReportGenerator } from './ExplicitUserIdWorkReportGenerator';
import { GroupedPullRequestsWorkReportGenerator } from './GroupedPullRequestsWorkReportGenerator';
import { MessageSourcer } from './MessageSourcer';
import { StatusReportSanitizer } from './StatusReportSanitizer';
import { SyntheticPrAndTicketReportGenerator } from './SyntheticPrAndTicketWorkReportGenerator';
import { SyntheticPrAndTicketReportGeneratorV2 } from './SyntheticPrAndTicketWorkReportGeneratorV2';
import { SyntheticPullRequestsWorkReportGenerator } from './SyntheticPullRequestsWorkReportGenerator';
import { UserReferenceReplacer } from './UserReferenceReplacer';
import { WithMessageWorkReportGenerator } from './WithMessageWorkReportGenerator';

@Module({
  imports: [
    BedrockChannelsModule,
    BedrockReportsModule,
    SlackNotificationsModule,
    UsersModule,
    SlackModule,
    JobQueuesModule,
    OrganizationsModule,
  ],
  providers: [
    BasicWorkReportGenerator,
    WithMessageWorkReportGenerator,
    SyntheticPullRequestsWorkReportGenerator,
    GroupedPullRequestsWorkReportGenerator,
    ExplicitUserIdWorkReportGenerator,
    MessageSourcer,
    UserReferenceReplacer,
    SyntheticPrAndTicketReportGenerator,
    StatusReportSanitizer,
    SyntheticPrAndTicketReportGeneratorV2,
  ],
  exports: [
    BasicWorkReportGenerator,
    WithMessageWorkReportGenerator,
    SyntheticPullRequestsWorkReportGenerator,
    GroupedPullRequestsWorkReportGenerator,
    ExplicitUserIdWorkReportGenerator,
    SyntheticPrAndTicketReportGenerator,
    SyntheticPrAndTicketReportGeneratorV2,
  ],
  controllers: [],
})
export class BedrockGeneratorModule {}
