import { FeedbackModule } from '@backend/feedback/feedback.module';
import { QuestionSetsModule } from '@backend/question_sets/question_sets.module';
import { TasksModule } from '@backend/tasks/tasks.module';
import { TeamModule } from '@backend/team/team.module';
import { UserNotificationsModule } from '@backend/user-notifications/user-notifications.module';
import { UsersModule } from '@backend/users/users.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { UpwardReview } from './upward-review.entity';
import { UpwardReviewsInternalController } from './upward-reviews-internal.controller';
import { UpwardReviewsController } from './upward-reviews.controller';
import { UpwardReviewsService } from './upward-reviews.service';

@Module({
  imports: [
    UserNotificationsModule,
    UsersModule,
    TeamModule,
    TypeOrmModule.forFeature([UpwardReview]),
    FeedbackModule,
    TasksModule,
    QuestionSetsModule,
  ],
  providers: [UpwardReviewsService],
  controllers: [UpwardReviewsController, UpwardReviewsInternalController],
  exports: [UpwardReviewsService],
})
export class UpwardReviewsModule {}
