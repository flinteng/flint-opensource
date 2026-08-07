import { EmailModule } from '@backend/email/email.module';
import { EventsModule } from '@backend/events/events.module';
import { OrganizationsModule } from '@backend/organizations/organizations.module';
import { QuestionSetsModule } from '@backend/question_sets/question_sets.module';
import { ReactionsModule } from '@backend/reactions/reactions.module';
import { SlackNotificationsModule } from '@backend/slack/notifications/slack_notifications.module';
import { TasksModule } from '@backend/tasks/tasks.module';
import { UsersModule } from '@backend/users/users.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { QuestionResponse } from '../questions/question_response.entity';
import { DraftResponse } from './draft_response.entity';
import { DraftResponseService } from './draft_response.service';
import { FeedbackController } from './feedback.controller';
import { Feedback } from './feedback.entity';
import { FeedbackService } from './feedback.service';
import { FeedbackRequestController } from './feedback_request.controller';
import { FeedbackRequest } from './feedback_request.entity';
import { FeedbackRequestService } from './feedback_request.service';
import { FeedbackRequestSlackController } from './feedback_request.slack';
import { QuestionResponseService } from './question_response.service';
import { SandboxFeedbackService } from './sandbox_feedback.service';

@Module({
  imports: [
    EventsModule,
    SlackNotificationsModule,
    UsersModule,
    ReactionsModule,
    TypeOrmModule.forFeature([
      Feedback,
      QuestionResponse,
      FeedbackRequest,
      DraftResponse,
    ]),
    OrganizationsModule,
    TasksModule,
    EmailModule,
    QuestionSetsModule,
  ],
  providers: [
    FeedbackService,
    QuestionResponseService,
    FeedbackRequestService,
    SandboxFeedbackService,
    DraftResponseService,
    FeedbackRequestSlackController,
  ],
  exports: [
    FeedbackService,
    FeedbackRequestService,
    SandboxFeedbackService,
    DraftResponseService,
  ],
  controllers: [FeedbackController, FeedbackRequestController],
})
export class FeedbackModule {}
