import { EmailModule } from '@backend/email/email.module';
import { ImpactsModule } from '@backend/impacts/impacts.module';
import { OrganizationsModule } from '@backend/organizations/organizations.module';
import { SlackNotificationsModule } from '@backend/slack/notifications/slack_notifications.module';
import { UsersModule } from '@backend/users/users.module';
import { Module } from '@nestjs/common';

import { InternalController } from './internal.controller';

@Module({
  imports: [
    ImpactsModule,
    UsersModule,
    OrganizationsModule,
    SlackNotificationsModule,
    EmailModule,
  ],
  controllers: [InternalController],
})
export class InternalModule {}
