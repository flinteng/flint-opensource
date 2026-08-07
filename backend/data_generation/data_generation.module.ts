import { CommentsModule } from '@backend/comments/comments.module';
import { FeedbackModule } from '@backend/feedback/feedback.module';
import { GoalsModule } from '@backend/goals/goals.module';
import { ImpactsModule } from '@backend/impacts/impacts.module';
import { OrganizationsModule } from '@backend/organizations/organizations.module';
import { ReactionsModule } from '@backend/reactions/reactions.module';
import { ReflectionConfigurationModule } from '@backend/reflections/configuration/reflection_configuration.module';
import { ReflectionsModule } from '@backend/reflections/reflections.module';
import { TasksModule } from '@backend/tasks/tasks.module';
import { TeamModule } from '@backend/team/team.module';
import { UsersModule } from '@backend/users/users.module';
import { Module } from '@nestjs/common';

import { TestDataFactory } from './factory';
import { TestDataClient } from './test_data_client';

@Module({
  imports: [
    OrganizationsModule,
    UsersModule,
    ImpactsModule,
    FeedbackModule,
    CommentsModule,
    ReactionsModule,
    TasksModule,
    TeamModule,
    ReflectionsModule,
    ReflectionConfigurationModule,
    GoalsModule,
  ],
  providers: [TestDataClient, TestDataFactory],
  exports: [TestDataFactory],
  controllers: [],
})
export class DataGenerationModule {}
