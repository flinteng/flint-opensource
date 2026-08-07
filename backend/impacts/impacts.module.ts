import { CommentsModule } from '@backend/comments/comments.module';
import { EventsModule } from '@backend/events/events.module';
import { FeedbackModule } from '@backend/feedback/feedback.module';
import { GoalsModule } from '@backend/goals/goals.module';
import { NotificationsModule } from '@backend/notifications/notifications.module';
import { OpenaiModule } from '@backend/openai/openai.module';
import { OrganizationsModule } from '@backend/organizations/organizations.module';
import { ReactionsModule } from '@backend/reactions/reactions.module';
import { SlackNotificationsModule } from '@backend/slack/notifications/slack_notifications.module';
import { TasksModule } from '@backend/tasks/tasks.module';
import { TeamModule } from '@backend/team/team.module';
import { UserNotificationsModule } from '@backend/user-notifications/user-notifications.module';
import { UsersModule } from '@backend/users/users.module';
import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CreateJournalEntryWorker } from './CreateJournalEntryWorker';
import { SlackSuggestionBuilder } from './SlackSuggestionBuilder';
import { Impact } from './impact.entity';
import { ImpactEntryNotifications } from './impact_entry.notifications';
import { ImpactsController } from './impacts.controller';
import { ImpactsService } from './impacts.service';
import { ImpactsSummaryService } from './impacts_summary.service';
import { JournalEntryCreateSlackController } from './journal_entry_create.slack';
import { JournalEntryFeedbackSlackController } from './journal_entry_feedback.slack';
import { JournalEntryFromMessageSlackController } from './journal_entry_from_message.slack';
import { SandboxImpactsService } from './sandbox_impacts.service';
import { SummarizeSlackMessage } from './slack/SummarizeSlackMessage';
import { SuggestEntrySlackController } from './suggest_entry.slack';
import { SuggestedEntry } from './suggested_entry.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Impact, SuggestedEntry]),
    UsersModule,
    OrganizationsModule,
    FeedbackModule,
    TasksModule,
    UserNotificationsModule,
    SlackNotificationsModule,
    CommentsModule,
    ReactionsModule,
    NotificationsModule,
    EventsModule,
    OpenaiModule,
    TeamModule,
    forwardRef(() => GoalsModule),
  ],
  providers: [
    ImpactsService,
    ImpactsSummaryService,
    ImpactEntryNotifications,
    SandboxImpactsService,
    SlackSuggestionBuilder,
    JournalEntryFeedbackSlackController,
    JournalEntryCreateSlackController,
    SuggestEntrySlackController,
    SummarizeSlackMessage,
    JournalEntryFromMessageSlackController,
    CreateJournalEntryWorker,
  ],
  exports: [
    ImpactsService,
    ImpactEntryNotifications,
    SandboxImpactsService,
    SuggestEntrySlackController,
  ],
  controllers: [ImpactsController],
})
export class ImpactsModule {}
