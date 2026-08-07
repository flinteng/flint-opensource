import { OrganizationsModule } from '@backend/organizations/organizations.module';
import { SlackNotificationsModule } from '@backend/slack/notifications/slack_notifications.module';
import { UsersModule } from '@backend/users/users.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SandboxTasksService } from './sandbox_tasks.service';
import { Task } from './task.entity';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Task]),
    UsersModule,
    OrganizationsModule,
    SlackNotificationsModule,
  ],
  providers: [TasksService, SandboxTasksService],
  exports: [TasksService, SandboxTasksService],
  controllers: [TasksController],
})
export class TasksModule {}
