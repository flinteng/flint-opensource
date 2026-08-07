import { GoalsModule } from '@backend/goals/goals.module';
import { OneOnOnesModule } from '@backend/one-on-one/one-on-ones.module';
import { OrganizationsModule } from '@backend/organizations/organizations.module';
import { SurveysModule } from '@backend/surveys/surveys.module';
import { TeamModule } from '@backend/team/team.module';
import { UserNotificationsModule } from '@backend/user-notifications/user-notifications.module';
import { UsersModule } from '@backend/users/users.module';
import { Module } from '@nestjs/common';

import { ActivityNotificationWorker } from './ActivityNotificationWorker';
import { ActivityNotificationsController } from './activity_notifications.controller';
import { ActivityNotificationsService } from './activity_notifications.service';

@Module({
  imports: [
    UsersModule,
    OrganizationsModule,
    UserNotificationsModule,
    GoalsModule,
    OneOnOnesModule,
    SurveysModule,
    TeamModule,
  ],
  providers: [ActivityNotificationsService, ActivityNotificationWorker],
  controllers: [ActivityNotificationsController],
})
export class ActivityNotificationsModule {}
