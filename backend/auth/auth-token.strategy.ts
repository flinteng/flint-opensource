import { EventsService } from '@backend/events/events.service';
import { User } from '@backend/users/user.entity';
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { createLoginWithTokenEvent } from '@shared/events';
import { Strategy } from 'passport-auth-token';

import { InvalidTokenException } from './InvalidTokenException';
import { AuthService } from './auth.service';

@Injectable()
export class AuthTokenStrategy extends PassportStrategy(Strategy, 'authtoken') {
  constructor(
    private readonly authService: AuthService,
    private readonly eventsService: EventsService,
  ) {
    super();
  }

  async validate(token: string): Promise<User> {
    const user = await this.authService.loginWithToken(token);
    if (!user) {
      throw new InvalidTokenException();
    }

    this.eventsService.record(createLoginWithTokenEvent(user));
    return user;
  }
}
