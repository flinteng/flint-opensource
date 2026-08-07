import { EventsService } from '@backend/events/events.service';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { LoginFlow, createLoginEvent } from '@shared/events';
import { Strategy } from 'passport-microsoft';

import { UnauthorizedEmailException } from './UnauthorizedEmailExceptionFilter';
import { AuthService } from './auth.service';

// based on  https://www.passportjs.org/packages/passport-microsoft/
@Injectable()
export class MicrosoftStrategy extends PassportStrategy(Strategy, 'microsoft') {
  constructor(
    private readonly eventsService: EventsService,
    configService: ConfigService,
    private readonly authService: AuthService,
  ) {
    super({
      clientID: configService.get<string>('MICROSOFT_CLIENT_ID'),
      clientSecret: configService.get<string>('MICROSOFT_CLIENT_SECRET'),
      callbackURL: configService.get<string>('MICROSOFT_CALLBACK_URL'),
      scope: ['user.read'],
    });
  }

  async validate(
    _accessToken: string,
    _refreshToken: string,
    profile: any,
    done: any,
  ): Promise<any> {
    console.log(profile);
    const email = profile.emails[0].value;

    const user = await this.authService.oauthLoginByEmail(email);
    if (!user) {
      throw new UnauthorizedEmailException(email);
    }

    this.eventsService.record(createLoginEvent(user, LoginFlow.MICROSOFT));
    done(null, user);

    return user;
  }
}

// interface MicrosoftProfile {
//     {
//         provider: 'microsoft',
//         name: { familyName: '', givenName: '' },
//         id: '7606cc699d0b370c',
//         displayName: ' ',
//         emails: [ { type: 'work', value: 'jamesflintperf@outlook.com' } ],
//         _raw: '{"@odata.context":"https://graph.microsoft.com/v1.0/$metadata#users/$entity","userPrincipalName":"jamesflintperf@outlook.com","id":"7606cc699d0b370c","displayName":" ","surname":"","givenName":"","preferredLanguage":"en-US","mail":"jamesflintperf@outlook.com","mobilePhone":null,"jobTitle":null,"officeLocation":null,"businessPhones":[]}',
//         _json: {
//           '@odata.context': 'https://graph.microsoft.com/v1.0/$metadata#users/$entity',
//           userPrincipalName: 'jamesflintperf@outlook.com',
//           id: '7606cc699d0b370c',
//           displayName: ' ',
//           surname: '',
//           givenName: '',
//           preferredLanguage: 'en-US',
//           mail: 'jamesflintperf@outlook.com',
//           mobilePhone: null,
//           jobTitle: null,
//           officeLocation: null,
//           businessPhones: []
//         }
//       }
// }
