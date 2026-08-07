import { AlignmentModule } from '@backend/alignment/alignment.module';
import { CommentsModule } from '@backend/comments/comments.module';
import { ImpactsModule } from '@backend/impacts/impacts.module';
import { OrganizationsModule } from '@backend/organizations/organizations.module';
import { ScheduledEventsModule } from '@backend/scheduled_events/scheduled_events.module';
import { SlackNotificationsModule } from '@backend/slack/notifications/slack_notifications.module';
import { UserNotificationsModule } from '@backend/user-notifications/user-notifications.module';
import { UsersModule } from '@backend/users/users.module';
import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CreateJournalAgendaItemEventWorker } from './CreateJournalAgendaItemEventWorker';
import { OneOnOneEventWorker } from './OneOnOneEventWorker';
import { ActionItem } from './action-item.entity';
import { AgendaItem } from './agenda-item.entity';
import { OneOnOneAutomationService } from './one-on-one-automation.service';
import { OneOnOneRelationship } from './one-on-one-relationship.entity';
import { OneOnOne } from './one-on-one.entity';
import { OneOnOnesController } from './one-on-ones.controller';
import { OneOnOnesService } from './one-on-ones.service';
import { WebSocketEventsGateway } from './websocket-events.gateway';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      OneOnOneRelationship,
      OneOnOne,
      AgendaItem,
      ActionItem,
    ]),
    forwardRef(() => ImpactsModule),
    UsersModule,
    OrganizationsModule,
    ScheduledEventsModule,
    SlackNotificationsModule,
    UserNotificationsModule,
    CommentsModule,
    forwardRef(() => AlignmentModule),
  ],
  providers: [
    OneOnOnesService,
    OneOnOneAutomationService,
    OneOnOneEventWorker,
    CreateJournalAgendaItemEventWorker,
    WebSocketEventsGateway,
  ],
  exports: [OneOnOnesService],
  controllers: [OneOnOnesController],
})
export class OneOnOnesModule {}
