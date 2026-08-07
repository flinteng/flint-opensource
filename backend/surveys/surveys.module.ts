import { EventsModule } from '@backend/events/events.module';
import { OneOnOnesModule } from '@backend/one-on-one/one-on-ones.module';
import { OrganizationsModule } from '@backend/organizations/organizations.module';
import { ScheduledEventsModule } from '@backend/scheduled_events/scheduled_events.module';
import { SlackNotificationsModule } from '@backend/slack/notifications/slack_notifications.module';
import { TasksModule } from '@backend/tasks/tasks.module';
import { UserNotificationsModule } from '@backend/user-notifications/user-notifications.module';
import { UsersModule } from '@backend/users/users.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SurveyEventWorker } from './SurveyEventWorker';
import { SurveyCycleExportService } from './survey-cycle-export.service';
import { SurveyCycle } from './survey-cycle.entity';
import { SurveyCyclesController } from './survey-cycles.controller';
import { SurveyCyclesService } from './survey-cycles.service';
import { SurveyParticipant } from './survey-participant.entity';
import { TakeSurveySlackController } from './take-survey.slack';

@Module({
  imports: [
    TypeOrmModule.forFeature([SurveyCycle, SurveyParticipant]),
    UsersModule,
    TasksModule,
    UserNotificationsModule,
    ScheduledEventsModule,
    SlackNotificationsModule,
    EventsModule,
    OrganizationsModule,
    OneOnOnesModule,
  ],
  providers: [
    SurveyCyclesService,
    SurveyCycleExportService,
    TakeSurveySlackController,
    SurveyEventWorker,
  ],
  exports: [SurveyCyclesService],
  controllers: [SurveyCyclesController],
})
export class SurveysModule {}
