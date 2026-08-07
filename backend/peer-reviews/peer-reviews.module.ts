import { FeedbackModule } from '@backend/feedback/feedback.module';
import { QuestionSetsModule } from '@backend/question_sets/question_sets.module';
import { TasksModule } from '@backend/tasks/tasks.module';
import { UserNotificationsModule } from '@backend/user-notifications/user-notifications.module';
import { UsersModule } from '@backend/users/users.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { PeerReview } from './peer-review.entity';
import { PeerReviewsInternalController } from './peer-reviews-internal.controller';
import { PeerReviewsController } from './peer-reviews.controller';
import { PeerReviewsService } from './peer-reviews.service';
import { PeerApprovalSlackController } from './peer_approval.slack';
import { PeerSelectionSlackController } from './peer_selection.slack';

@Module({
  imports: [
    UserNotificationsModule,
    UsersModule,
    TypeOrmModule.forFeature([PeerReview]),
    FeedbackModule,
    TasksModule,
    QuestionSetsModule,
  ],
  providers: [
    PeerReviewsService,
    PeerSelectionSlackController,
    PeerApprovalSlackController,
  ],
  controllers: [PeerReviewsController, PeerReviewsInternalController],
  exports: [PeerReviewsService],
})
export class PeerReviewsModule {}
