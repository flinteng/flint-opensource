import { CommentsModule } from '@backend/comments/comments.module';
import { EventsModule } from '@backend/events/events.module';
import { ImpactsModule } from '@backend/impacts/impacts.module';
import { OrganizationsModule } from '@backend/organizations/organizations.module';
import { QuestionSetsModule } from '@backend/question_sets/question_sets.module';
import { ReactionsModule } from '@backend/reactions/reactions.module';
import { SlackNotificationsModule } from '@backend/slack/notifications/slack_notifications.module';
import { TagModule } from '@backend/tags/tag.module';
import { TasksModule } from '@backend/tasks/tasks.module';
import { UserNotificationsModule } from '@backend/user-notifications/user-notifications.module';
import { UsersModule } from '@backend/users/users.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CommentSubscriber } from './comment.subscriber';
import { Reflection } from './reflection.entity';
import { ReflectionSlackController } from './reflection.slack';
import { ReflectionResponse } from './reflection_response.entity';
import { ReflectionsController } from './reflections.controller';
import { ReflectionsService } from './reflections.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Reflection, ReflectionResponse]),
    ImpactsModule,
    UsersModule,
    SlackNotificationsModule,
    TagModule,
    TasksModule,
    ReactionsModule,
    CommentsModule,
    OrganizationsModule,
    EventsModule,
    UserNotificationsModule,
    QuestionSetsModule,
  ],
  providers: [ReflectionsService, ReflectionSlackController, CommentSubscriber],
  exports: [ReflectionsService, ReflectionSlackController],
  controllers: [ReflectionsController],
})
export class ReflectionsModule {}
