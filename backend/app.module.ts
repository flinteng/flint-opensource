import { BullModule } from '@nestjs/bull';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { ServeStaticModule } from '@nestjs/serve-static';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LoggerModule } from 'nestjs-pino';
import { join } from 'path';
import pino from 'pino';

import { AccessModule } from './access/access.module';
import { ActivityModule } from './activity/activity.module';
import { ActivityNotificationsModule } from './activity/activity_notifications.module';
import { AlignmentModule } from './alignment/alignment.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { AppController } from './app.controller';
import { AuditModule } from './audit/audit.module';
import { AuthModule } from './auth/auth.module';
import { AuthValidationModule } from './auth/validation/AuthValidationModule';
import { BedrockConfigurationModule } from './bedrock/configuration/bedrock-configuration.module';
import { CommentsModule } from './comments/comments.module';
import { config } from './config';
import { DeactivationModule } from './deactivation/deactivation.module';
import { EmailModule } from './email/email.module';
import { ErrorsModule } from './errors/errors.module';
import { EventsModule } from './events/events.module';
import { FeaturesModule } from './features/features.module';
import { FeedbackModule } from './feedback/feedback.module';
import { GithubSuggestionsModule } from './github/github-suggestions/github-suggestions.module';
import { GithubModule } from './github/github.module';
import { GoalsModule } from './goals/goals.module';
import { GroupsModule } from './groups/groups.module';
import { ImpactsModule } from './impacts/impacts.module';
import { InternalModule } from './internal/internal.module';
import { JiraModule } from './jira/jira.module';
import { JiraRefreshModule } from './jira/refresh/jira-refresh.module';
import { JobQueuesModule } from './job_queues/job_queues.module';
import { MessagesModule } from './messages/messages.module';
import { NotificationsModule } from './notifications/notifications.module';
import { OmnisearchModule } from './omnisearch/omnisearch.module';
import { OnaModule } from './ona/ona.module';
import { OneOnOnesModule } from './one-on-one/one-on-ones.module';
import { OpenaiModule } from './openai/openai.module';
import { OrganizationsModule } from './organizations/organizations.module';
import { PeerReviewsModule } from './peer-reviews/peer-reviews.module';
import { PerformanceModule } from './performance/performance.module';
import { QuestionSetsModule } from './question_sets/question_sets.module';
import { QuestionsModule } from './questions/questions.module';
import { ReactionsModule } from './reactions/reactions.module';
import { ReflectionConfigurationModule } from './reflections/configuration/reflection_configuration.module';
import { ReflectionsModule } from './reflections/reflections.module';
import { ReviewCyclesModule } from './review-cycles/review-cycles.module';
import { SandboxModule } from './sandbox/sandbox.module';
import { ScheduledEventsModule } from './scheduled_events/scheduled_events.module';
import { SchedulerModule } from './scheduler/scheduler.module';
import { SlackNotificationsModule } from './slack/notifications/slack_notifications.module';
import { SlackModule } from './slack/slack.module';
import { SlackEventsModule } from './slack_events/slack_events.module';
import { SlackInteractionsModule } from './slack_interactions/slack_interactions.module';
import { SurveysModule } from './surveys/surveys.module';
import { TagModule } from './tags/tag.module';
import { TasksModule } from './tasks/tasks.module';
import { TeamSummaryModule } from './team/summary/team_summary.module';
import { TeamModule } from './team/team.module';
import { connectionOptions } from './typeorm.config';
import { UpwardReviewsModule } from './upward-reviews/upward-reviews.module';
import { UserNotificationsModule } from './user-notifications/user-notifications.module';
import { UserSyncingModule } from './user_syncing/user_syncing.module';
import { UsersModule } from './users/users.module';
import { WorkdayModule } from './workday/workday.module';

@Module({
  imports: [
    // todo(james) figure out better static asset deployment (nginx?)
    process.env.DISABLE_WEB_ASSETS !== 'true'
      ? ServeStaticModule.forRoot({
          rootPath: join(process.cwd(), 'web_dist'),
        })
      : null,
    config.nodeEnv === 'production' || config.nodeEnv === 'staging'
      ? LoggerModule.forRoot({
          pinoHttp: {
            logger: pino({
              redact: ['req.headers.authorization', 'req.headers.cookie'], // redact authorization and cookie from request headers
            }),
          },
        })
      : null,
    ErrorsModule,
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '.env.local'],
    }),
    TypeOrmModule.forRoot({
      ...connectionOptions,
      extra: { idleTimeoutMillis: 60000 },
      migrationsRun: config.nodeEnv !== 'testing',
    }),
    config.nodeEnv !== 'testing'
      ? BullModule.forRoot({
          redis: {
            host: process.env.REDIS_HOST,
            port: 6379,
          },
          defaultJobOptions: {
            removeOnComplete: { age: 60 * 60 * 24 * 21 }, // Keep complete jobs around for 21 days by default on all queues.
          },
        })
      : null,
    ActivityModule,
    FeaturesModule,
    EventsModule,
    ScheduleModule.forRoot(),
    UsersModule,
    AuthModule,
    SlackNotificationsModule,
    NotificationsModule,
    FeedbackModule,
    SlackModule,
    OrganizationsModule,
    TasksModule,
    OpenaiModule,
    TeamModule,
    TeamSummaryModule,
    ImpactsModule,
    ReactionsModule,
    CommentsModule,
    OnaModule,
    GithubModule,
    GithubSuggestionsModule,
    AuditModule,
    SandboxModule,
    ReflectionsModule,
    ReflectionConfigurationModule,
    TagModule,
    SchedulerModule,
    SlackInteractionsModule,
    PeerReviewsModule,
    ReviewCyclesModule,
    WorkdayModule,
    InternalModule,
    UserSyncingModule,
    QuestionsModule,
    SurveysModule,
    EmailModule,
    UserNotificationsModule,
    ScheduledEventsModule,
    MessagesModule,
    GoalsModule,
    AuthValidationModule,
    AccessModule,
    OneOnOnesModule,
    AlignmentModule,
    GroupsModule,
    JobQueuesModule,
    OmnisearchModule,
    SlackEventsModule,
    PerformanceModule,
    AnalyticsModule,
    DeactivationModule.enabled(),
    ActivityNotificationsModule,
    BedrockConfigurationModule,
    QuestionSetsModule,
    UpwardReviewsModule,
    JiraModule,
    JiraRefreshModule,
  ].filter((i) => !!i),
  controllers: [AppController],
})
export class AppModule {}
