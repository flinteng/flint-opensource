import { CommentsModule } from '@backend/comments/comments.module';
import { OneOnOnesModule } from '@backend/one-on-one/one-on-ones.module';
import { OrganizationsModule } from '@backend/organizations/organizations.module';
import { UserNotificationsModule } from '@backend/user-notifications/user-notifications.module';
import { UsersModule } from '@backend/users/users.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { GoalList } from './goal-list.entity';
import { Goal } from './goal.entity';
import { GoalCommentSubscriber } from './goal_comment.subscriber';
import { GoalsController } from './goals.controller';
import { GoalsService } from './goals.service';

@Module({
  providers: [GoalsService, GoalCommentSubscriber],
  controllers: [GoalsController],
  imports: [
    TypeOrmModule.forFeature([Goal, GoalList]),
    CommentsModule,
    UserNotificationsModule,
    UsersModule,
    OneOnOnesModule,
    OrganizationsModule,
  ],
  exports: [GoalsService],
})
export class GoalsModule {}
