import { UsersService } from '@backend/users/users.service';
import { Injectable } from '@nestjs/common';
import { PassportSerializer } from '@nestjs/passport';
import { IUser } from '@shared/types';

import { ISessionUserSnapshot } from './session_user';

@Injectable()
export class SessionSerializer extends PassportSerializer {
  constructor(private readonly usersService: UsersService) {
    super();
  }

  serializeUser(user: any, done: (err: Error, user: any) => void): any {
    // TODO: Once we are happy with the deserializing logic, we
    // can start just writing only the token and organizationToken
    // to the session instead of the full user object.
    done(null, user);
  }

  deserializeUser(
    payload: SerializedUser,
    done: (err: Error, payload: ISessionUserSnapshot) => void,
  ): any {
    process.nextTick(async () => {
      const snapshot = await this.usersService.getSessionUserSnapshot(
        payload.token,
      );
      done(null, snapshot);
    });
  }
}

interface SerializedUser extends Pick<IUser, 'token' | 'organizationToken'> {}
