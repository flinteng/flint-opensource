import { EventsModule } from '@backend/events/events.module';
import { NotificationsModule } from '@backend/notifications/notifications.module';
import { OpenaiModule } from '@backend/openai/openai.module';
import { OrganizationsModule } from '@backend/organizations/organizations.module';
import { UsersModule } from '@backend/users/users.module';
import { Module, forwardRef } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SlackAccessChecker } from './SlackAccessChecker';
import { SlackNotificationsModule } from './notifications/slack_notifications.module';
import { SignatureVerifier } from './signature_verifier';
import { SlackController } from './slack.controller';
import { SlackAccess } from './slack_access.entity';
import { SlackAccessService } from './slack_access.service';
import { SlackTrackingService } from './slack_tracking.service';

@Module({
  imports: [
    OrganizationsModule,
    UsersModule,
    NotificationsModule,
    EventsModule,
    OpenaiModule,
    TypeOrmModule.forFeature([SlackAccess]),
    ConfigModule,
    forwardRef(() => SlackNotificationsModule),
  ],
  providers: [
    SlackTrackingService,
    SlackAccessService,
    SlackAccessChecker,
    SignatureVerifier,
  ],
  exports: [
    SlackTrackingService,
    SignatureVerifier,
    SlackAccessService,
    SlackAccessChecker,
  ],
  controllers: [SlackController],
})
export class SlackModule {}
