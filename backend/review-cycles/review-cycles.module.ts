import { AccessModule } from '@backend/access/access.module';
import { EventsModule } from '@backend/events/events.module';
import { FeedbackModule } from '@backend/feedback/feedback.module';
import { ImpactsModule } from '@backend/impacts/impacts.module';
import { OrganizationsModule } from '@backend/organizations/organizations.module';
import { PeerReviewsModule } from '@backend/peer-reviews/peer-reviews.module';
import { QuestionSetsModule } from '@backend/question_sets/question_sets.module';
import { QuestionsModule } from '@backend/questions/questions.module';
import { ReactionsModule } from '@backend/reactions/reactions.module';
import { ReflectionsModule } from '@backend/reflections/reflections.module';
import { ScheduledEventsModule } from '@backend/scheduled_events/scheduled_events.module';
import { SlackNotificationsModule } from '@backend/slack/notifications/slack_notifications.module';
import { SlackModule } from '@backend/slack/slack.module';
import { TasksModule } from '@backend/tasks/tasks.module';
import { UpwardReviewsModule } from '@backend/upward-reviews/upward-reviews.module';
import { UserNotificationsModule } from '@backend/user-notifications/user-notifications.module';
import { UsersModule } from '@backend/users/users.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ReviewCycleBatchEventWorker } from './ReviewCycleBatchEventWorker';
import { ReviewCycleEventHandler } from './ReviewCycleEventHandler';
import { ReviewCycleEventWorker } from './ReviewCycleEventWorker';
import { CycleReflectionSlackController } from './cycle-reflection.slack';
import { ReviewCycleBatchEvent } from './review-cycle-batch-event.entity';
import { ReviewCycleEvent } from './review-cycle-event.entity';
import { ReviewCycleExportService } from './review-cycle-export.service';
import { ReviewCycle } from './review-cycle.entity';
import { ReviewCyclesController } from './review-cycles.controller';
import { ReviewCyclesService } from './review-cycles.service';
import { ReviewsService } from './review.service';
import { ShareReviewSlackController } from './share_review.slack';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ReviewCycle,
      ReviewCycleEvent,
      ReviewCycleBatchEvent,
    ]),
    UsersModule,
    PeerReviewsModule,
    UpwardReviewsModule,
    ReflectionsModule,
    SlackNotificationsModule,
    FeedbackModule,
    TasksModule,
    UserNotificationsModule,
    EventsModule,
    ScheduledEventsModule,
    ReactionsModule,
    ImpactsModule,
    OrganizationsModule,
    QuestionSetsModule,
    SlackModule,
    QuestionsModule,
    AccessModule,
  ],
  providers: [
    ReviewsService,
    ReviewCyclesService,
    ReviewCycleEventWorker,
    ShareReviewSlackController,
    CycleReflectionSlackController,
    ReviewCycleExportService,
    ReviewCycleEventHandler,
    ReviewCycleBatchEventWorker,
  ],
  controllers: [ReviewCyclesController],
})
export class ReviewCyclesModule {}
