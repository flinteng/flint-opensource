import { EventsService } from '@backend/events/events.service';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { LoginFlow, createLoginEvent } from '@shared/events';
import { Strategy, VerifyCallback } from 'passport-google-oauth2';

import { UnauthorizedEmailException } from './UnauthorizedEmailExceptionFilter';
import { AuthService } from './auth.service';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(
    private readonly eventsService: EventsService,
    configService: ConfigService,
    private readonly authService: AuthService,
  ) {
    super({
      clientID: configService.get<string>('GOOGLE_CLIENT_ID'),
      clientSecret: configService.get<string>('GOOGLE_CLIENT_SECRET'),
      callbackURL: configService.get<string>('GOOGLE_CALLBACK_URL'),
      scope: ['profile', 'email'],
    });
  }

  async validate(
    _accessToken: string,
    _refreshToken: string,
    profile: GoogleProfile,
    done: VerifyCallback,
  ): Promise<any> {
    const { email } = profile;

    const user = await this.authService.oauthLoginByEmail(email);
    if (!user) {
      throw new UnauthorizedEmailException(email);
    }

    this.eventsService.record(createLoginEvent(user, LoginFlow.GOOGLE));
    done(null, user);

    return user;
  }
}

interface GoogleProfile {
  provider: 'google';
  sub: string;
  id: string;
  displayName: string;
  name: { givenName: string; familyName: string };
  email_verified: boolean;
  verified: boolean;
  language: string;
  locale?: string;
  email: string;
  emails: GoogleEmail[];
  photos: GooglePhoto[];
  picture: string;
}

interface GooglePhoto {
  value: string;
  type: string;
}
interface GoogleEmail {
  value: string;
  type: string;
}
