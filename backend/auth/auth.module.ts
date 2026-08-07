import { config } from '@backend/config';
import { EmailModule } from '@backend/email/email.module';
import { EventsModule } from '@backend/events/events.module';
import { OrganizationsModule } from '@backend/organizations/organizations.module';
import { SlackNotificationsModule } from '@backend/slack/notifications/slack_notifications.module';
import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';

import { UsersModule } from '../users/users.module';
import { AuthTokenStrategy } from './auth-token.strategy';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { ForceRefreshService } from './force-refresh.service';
import { GoogleStrategy } from './google.strategy';
import { InternalGuard } from './internal_guard';
import { LocalStrategy } from './local.strategy';
import { LoginCodeStrategy } from './login-code.strategy';
import { MicrosoftStrategy } from './microsoft.stategy';
import { RolesGuard } from './roles.guard';
import { SessionSerializer } from './session.serializer';

const providers = [
  AuthService,
  RolesGuard,
  InternalGuard,
  LocalStrategy,
  LoginCodeStrategy,
  AuthTokenStrategy,
  config.nodeEnv !== 'testing' ? GoogleStrategy : undefined,
  MicrosoftStrategy,
  SessionSerializer,
  ForceRefreshService,
].filter((provider) => !!provider);

@Module({
  imports: [
    PassportModule.register({ session: true }),
    EventsModule,
    UsersModule,
    OrganizationsModule,
    SlackNotificationsModule,
    EmailModule,
  ],
  providers,
  controllers: [AuthController],
  exports: [RolesGuard, InternalGuard],
})
export class AuthModule {}
