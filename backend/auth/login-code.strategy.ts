import { EventsService } from '@backend/events/events.service';
import { User } from '@backend/users/user.entity';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { LoginFlow, createLoginEvent } from '@shared/events';
import { Strategy } from 'passport-json';

import { AuthService } from './auth.service';

@Injectable()
export class LoginCodeStrategy extends PassportStrategy(
  Strategy,
  'login-code',
) {
  constructor(
    private readonly authService: AuthService,
    private readonly eventsService: EventsService,
  ) {
    // This is not obvious but these props are passed to the passport-json Strategy
    // options defined here https://www.passportjs.org/packages/passport-json/#available-options
    super({ usernameProp: 'email', passwordProp: 'code' });
  }

  async validate(email: string, code: string): Promise<User> {
    const user = await this.authService.loginWithCode(
      email.toLowerCase(),
      code,
    );

    if (!user) {
      throw new UnauthorizedException();
    }

    this.eventsService.record(createLoginEvent(user, LoginFlow.CODE));
    return user;
  }
}
