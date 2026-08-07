import { GithubModule } from '@backend/github/github.module';
import { JiraClientModule } from '@backend/jira/client/jira-client.module';
import { JobQueuesModule } from '@backend/job_queues/job_queues.module';
import { OrganizationsModule } from '@backend/organizations/organizations.module';
import { SlackNotificationsModule } from '@backend/slack/notifications/slack_notifications.module';
import { SlackModule } from '@backend/slack/slack.module';
import { UsersModule } from '@backend/users/users.module';
import { Module } from '@nestjs/common';

import { DebugBedrockConfigurationWorker } from './DebugBedrockConfigurationWorker';
import { GenerateBedrockReportWorker } from './GenerateBedrockReportWorker';
import { SendBedrockReportWorker } from './SendBedrockReportWorker';
import { TicketFetcher } from './TicketFetcher';
import { TicketParser } from './TicketParser';
import { BedrockService } from './bedrock.service';
import { BedrockConfigurationModule } from './configuration/bedrock-configuration.module';
import { BedrockGeneratorModule } from './generators/bedrock-generators.module';
import { BedrockMessagesModule } from './messages/bedrock-messages.module';
import { BedrockReportsModule } from './reports/bedrock-reports.module';

@Module({
  imports: [
    BedrockMessagesModule,
    BedrockConfigurationModule,
    BedrockReportsModule,
    SlackNotificationsModule,
    UsersModule,
    SlackModule,
    JobQueuesModule,
    OrganizationsModule,
    BedrockGeneratorModule,
    JiraClientModule,
    GithubModule,
  ],
  providers: [
    BedrockService,
    GenerateBedrockReportWorker,
    SendBedrockReportWorker,
    DebugBedrockConfigurationWorker,
    TicketParser,
    TicketFetcher,
  ],
  exports: [BedrockService],
  controllers: [],
})
export class BedrockModule {}
