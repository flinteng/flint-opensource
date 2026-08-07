import { ImpactsModule } from '@backend/impacts/impacts.module';
import { OrganizationsModule } from '@backend/organizations/organizations.module';
import { SlackNotificationsModule } from '@backend/slack/notifications/slack_notifications.module';
import { TasksModule } from '@backend/tasks/tasks.module';
import { UsersModule } from '@backend/users/users.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ReflectionsModule } from '../reflections.module';
import { ReflectionConfigurationController } from './reflection_configuration.controller';
import { ReflectionConfiguration } from './reflection_configuration.entity';
import { ReflectionConfigurationService } from './reflection_configuration.service';
import { ReflectionScheduleEvent } from './reflection_schedule_event.entity';
import { ReflectionScheduler } from './reflection_scheduler';

@Module({
  imports: [
    ReflectionsModule,
    TypeOrmModule.forFeature([
      ReflectionConfiguration,
      ReflectionScheduleEvent,
    ]),
    UsersModule,
    OrganizationsModule,
    ImpactsModule,
    TasksModule,
    SlackNotificationsModule,
  ],
  providers: [ReflectionConfigurationService, ReflectionScheduler],
  exports: [ReflectionConfigurationService],
  controllers: [ReflectionConfigurationController],
})
export class ReflectionConfigurationModule {}
