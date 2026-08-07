import { EventsService } from '@backend/events/events.service';
import { User } from '@backend/users/user.entity';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { LoginFlow, createLoginEvent } from '@shared/events';
import { Strategy } from 'passport-json';

import { AuthService } from './auth.service';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy, 'local') {
  constructor(
    private readonly authService: AuthService,
    private readonly eventsService: EventsService,
  ) {
    // This is not obvious but these props are passed to the passport-json Strategy
    // options defined here https://www.passportjs.org/packages/passport-json/#available-options
    super({ usernameProp: 'email' });
  }

  async validate(email: string, password: string): Promise<User> {
    const user = await this.authService.login(email.toLowerCase(), password);

    if (!user) {
      throw new UnauthorizedException();
    }

    this.eventsService.record(createLoginEvent(user, LoginFlow.PASSWORD));
    return user;
  }
}
