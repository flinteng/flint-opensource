import { validatePassword } from '@backend/common/passwords';
import { EmailService } from '@backend/email/email.service';
import { EventsService } from '@backend/events/events.service';
import { OrganizationsService } from '@backend/organizations/organizations.service';
import { SlackNotificationsService } from '@backend/slack/notifications/slack_notifications.service';
import { User } from '@backend/users/user.entity';
import { UsersService } from '@backend/users/users.service';
import { Injectable, Logger } from '@nestjs/common';
import { LoginFailedReason, createLoginFailedEvent } from '@shared/events';
import { INACTIVE_USER_ROLES, UserRole } from '@shared/types';
import { validateEmail } from '@shared/validation/validateEmail';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly loginCodesEnabled =
    process.env.LOGIN_CODES_ENABLED === 'true';

  constructor(
    private readonly eventsService: EventsService,
    private readonly usersService: UsersService,
    private readonly organizationsService: OrganizationsService,
    private readonly slackNotificationsService: SlackNotificationsService,
    private readonly emailService: EmailService,
  ) {}

  async loginWithToken(token: string): Promise<User | null> {
    const user = await this.usersService.getByLoginToken(token);
    if (!user) {
      return null;
    }
    const organization = await this.organizationsService.getByToken(
      user.organizationToken,
    );
    if (!organization.sandboxMode) {
      return null;
    }

    return user;
  }

  async sendLoginCode(email: string) {
    if (!this.loginCodesEnabled) {
      this.logger.error(
        `Receive a request for a login code but they are disabled: ${email}`,
      );
      return;
    }

    const user = await this.usersService.getByOAuthEmail(email);
    if (!user) {
      const errorMessage = `Cannot send login code, email ${email} does not match a user in our system`;
      this.logger.error(errorMessage);
      this.slackNotificationsService.sendInternalNotification(errorMessage);
      if (validateEmail(email)) {
        this.logger.log(
          `Sending email for invalid login code request for: ${email}`,
        );
        await this.emailService.sendExternalEmail(
          {
            email,
          },
          {
            subject: 'Unable to provide a verification code to sign into Flint',
            message: `We received a request to sign into Flint using this email address, ${email}, but unfortunately there is no account in our system with this email. Please try another email address or confirm with your Flint administrator.`,
            buttonText: 'Sign in to Flint',
            buttonLink: `${process.env.FLINT_WEB_URL}/auth/login`,
          },
        );
      }
      return;
    }

    this.logger.log(`Sending login code email to ${user.token}`);
    const loginCode = await this.usersService.createLoginCode(user.token);
    await this.emailService.sendExternalEmail(
      {
        email,
        name: user.name,
      },
      {
        subject: 'Verification code to sign into Flint',
        message: `Your verification code is: ${loginCode}`,
      },
    );
  }

  async login(email: string, password: string): Promise<User | null> {
    this.logger.log(`Email login: ${email}`);
    const user = await this.usersService.getByEmail(email);
    if (!user) {
      this.eventsService.record(
        createLoginFailedEvent(LoginFailedReason.INVALID_EMAIL),
      );
    }

    if (!(await this.canUserLogin(user, email))) {
      return null;
    }

    const isPasswordValid = await validatePassword(password, user.password);
    if (!isPasswordValid) {
      this.eventsService.record(
        createLoginFailedEvent(LoginFailedReason.INVALID_PASSWORD),
      );
      this.logger.log(`User with ${email} provided invalid password`);
      return null;
    }

    await this.handleFirstLogin(user);
    return user;
  }

  async loginWithCode(email: string, code: string): Promise<User | null> {
    if (!this.loginCodesEnabled) {
      return null;
    }

    this.logger.log(`Email login with code: ${email}`);
    const user = await this.usersService.getByOAuthEmail(email);
    if (!user) {
      this.eventsService.record(
        createLoginFailedEvent(LoginFailedReason.INVALID_EMAIL),
      );
    }

    if (!(await this.canUserLogin(user, email))) {
      return null;
    }

    const isCodeValid = await this.usersService.useLoginCode(user.token, code);
    if (!isCodeValid) {
      this.eventsService.record(
        createLoginFailedEvent(LoginFailedReason.INVALID_CODE),
      );
      this.logger.log(`User with ${email} provided invalid code`);
      return null;
    }

    await this.handleFirstLogin(user);
    return user;
  }

  async oauthLoginByEmail(email: string): Promise<User | null> {
    this.logger.debug(`OAuth login user ${email}`);
    const user = await this.usersService.getByOAuthEmail(email);
    if (!user) {
      this.slackNotificationsService.sendInternalNotification(
        `OAuth authorized an unknown email address: ${email}`,
      );
      this.eventsService.record(
        createLoginFailedEvent(LoginFailedReason.INVALID_OAUTH_EMAIL),
      );
    }
    if (!(await this.canUserLogin(user, email))) {
      return null;
    }

    await this.handleFirstLogin(user);
    return user;
  }

  private async canUserLogin(user: User, email: string) {
    if (!user) {
      this.logger.log(`User with ${email} not found`);
      return false;
    }

    const organization = user.organizationToken
      ? await this.organizationsService.getByToken(user.organizationToken)
      : null;
    if (
      user.role === UserRole.ADMIN ||
      user.role === UserRole.HR_ADMIN ||
      user.role === UserRole.SUPER ||
      user.role === UserRole.OPERATIONS
    ) {
      return true;
    } else if (INACTIVE_USER_ROLES.includes(user.role)) {
      this.logger.log(`User ${email} is ${user.role}}`);
      const organizationToken = organization?.token ?? '[NO ORGANIZATION]';
      const organizationName = organization?.name ?? '[NO ORGANIZATION]';
      this.slackNotificationsService.sendInternalNotification(
        `🚨 Login failure: user ${user.name} (\`${user.token}\`) of ${organizationName} (\`${organizationToken}\`) has role \`${user.role}\``,
      );
      return false;
    }

    if (!organization?.activationDate) {
      this.logger.log(`User ${email} is on an inactive organization`);

      const organizationToken = organization?.token ?? '[NO ORGANIZATION]';
      const organizationName = organization?.name ?? '[NO ORGANIZATION]';
      this.slackNotificationsService.sendInternalNotification(
        `🚨 Login failure: user ${user.name} (\`${user.token}\`) is on an inactive org ${organizationName} (\`${organizationToken}\`)`,
      );
      this.eventsService.record(
        createLoginFailedEvent(
          LoginFailedReason.ORGANIZATION_INACTIVE,
          organization.token,
        ),
      );
      return false;
    }

    return true;
  }

  private async handleFirstLogin(user: User) {
    if (!user.firstLoginDate) {
      await this.usersService.update(user.token, {
        firstLoginDate: new Date(Date.now()),
      });
    }
  }
}
