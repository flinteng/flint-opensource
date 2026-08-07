import { redirect } from '@backend/common/redirect';
import { EventsService } from '@backend/events/events.service';
import { FeaturesService } from '@backend/features/features.service';
import { OrganizationsService } from '@backend/organizations/organizations.service';
import { UsersService } from '@backend/users/users.service';
import {
  BadRequestException,
  Body,
  ClassSerializerInterceptor,
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  Logger,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  Request,
  Res,
  UseFilters,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { IBuildInfo } from '@shared/app';
import { IFeatureOverride } from '@shared/features';
import { IOrganization, ISession, UserRole, UserToken } from '@shared/types';
import { Response } from 'express';

import { InvalidTokenExceptionFilter } from './InvalidTokenException';
import { UnauthorizedEmailExceptionFilter } from './UnauthorizedEmailExceptionFilter';
import { AuthTokenAuthGuard } from './auth-token.guard';
import { AuthService } from './auth.service';
import { CurrentUser, ImpersonatorUser } from './current-user.decorator';
import { ForceRefreshService } from './force-refresh.service';
import { GoogleAuthGuard } from './google-auth.guard';
import { LocalAuthGuard } from './local-auth.guard';
import { LoginCodeAuthGuard } from './login-code-auth.guard';
import { MicrosoftAuthGuard } from './microsoft-auth.guard';
import { Roles } from './roles.decorator';
import { RolesGuard } from './roles.guard';
import { ISessionUserSnapshot } from './session_user';

@Controller('auth')
@UseInterceptors(ClassSerializerInterceptor)
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
    private readonly organizationsService: OrganizationsService,
    private readonly featuresService: FeaturesService,
    private readonly forceRefreshService: ForceRefreshService,
    private readonly eventsService: EventsService,
  ) {}

  @UseGuards(LocalAuthGuard)
  @Post('login')
  login(@Request() req) {
    return req.user;
  }

  @UseGuards(LoginCodeAuthGuard)
  @Post('loginWithCode')
  loginWithCode(@Request() req) {
    return req.user;
  }

  @UseGuards(AuthTokenAuthGuard)
  @UseFilters(InvalidTokenExceptionFilter)
  @Get('sandbox/login')
  loginWithToken(@Res() res: Response) {
    redirect(res, '/redirect');
  }

  @Post('loginCode')
  requestLoginCode(@Body('email') email: string) {
    if (!email) {
      throw new BadRequestException();
    }

    return this.authService.sendLoginCode(email);
  }

  @UseGuards(GoogleAuthGuard)
  @Get('google')
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  googleOAuth() {}

  @UseGuards(GoogleAuthGuard)
  @UseFilters(UnauthorizedEmailExceptionFilter)
  @Get('google/callback')
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  googleOAuthCallback(
    @Res() res: Response,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    this.logger.log(`Google OAuth success callback for ${currentUser.token}`);
    redirect(res, '/redirect');
  }

  @UseGuards(MicrosoftAuthGuard)
  @Get('microsoft')
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  microsoftOAuth() {}

  @UseGuards(MicrosoftAuthGuard)
  @UseFilters(UnauthorizedEmailExceptionFilter)
  @Get('microsoft/callback')
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  microsoftOAuthCallback(
    @Res() res: Response,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    this.logger.log(
      `Microsoft OAuth success callback for ${currentUser.token}`,
    );
    redirect(res, '/redirect');
  }

  @Get('build/info')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER, UserRole.OPERATIONS)
  buildInfo(): Promise<IBuildInfo> {
    return this.forceRefreshService.getBuildInfo();
  }

  @Put('build/expiry')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER, UserRole.OPERATIONS)
  overrideBuildExpiry(@Body('expiry', new ParseIntPipe()) expiry: number) {
    return this.forceRefreshService.overrideBuildExpiry(expiry);
  }

  @Put('impersonate/:userToken')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER, UserRole.OPERATIONS)
  async impersonate(
    @Request() req,
    @Param('userToken') userToken: UserToken,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    if (!req.session) {
      throw new BadRequestException();
    }

    this.logger.log(`Impersonating ${userToken} by ${currentUser.token}`);
    const userToImpersonate = await this.usersService.getSessionUserSnapshot(
      userToken,
    );
    if (!userToImpersonate) {
      throw new NotFoundException();
    }
    if (currentUser.role === UserRole.OPERATIONS) {
      const organization = await this.organizationsService.getByToken(
        userToImpersonate.organizationToken,
      );
      if (!organization?.sandboxMode && !organization.opsCanImpersonate) {
        throw new BadRequestException();
      }
    }

    req.session.impersonating = userToImpersonate;
  }

  @Delete('impersonate')
  async unimpersonate(
    @Request() req,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    if (!req.session) {
      throw new BadRequestException();
    }

    this.logger.log(`Unimpersonating by ${currentUser.token}`);

    delete req.session.impersonating;
  }

  @Delete('session')
  logout(@Request() req, @CurrentUser() currentUser: ISessionUserSnapshot) {
    this.logger.log(`Logging out ${currentUser.token}`);
    req.session.destroy();
    return {};
  }

  @Get('invalid-session')
  async invalidSession(): Promise<ISession> {
    return {};
  }

  @Post('bad-request')
  async badRequest(): Promise<ISession> {
    throw new BadRequestException();
  }

  @Get('session')
  async session(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @ImpersonatorUser() impersonatorUser: ISessionUserSnapshot,
    @Query(
      'buildtime',
      new DefaultValuePipe(new Date().getTime()),
      ParseIntPipe,
    )
    buildtime?: number,
    @Query('buildhash') buildhash?: string,
  ): Promise<ISession> {
    const needsRefresh = await this.forceRefreshService.checkNeedsRefresh(
      buildtime,
      buildhash,
      currentUser,
    );
    if (!currentUser) {
      return { needsRefresh };
    }

    let organization: IOrganization;
    let features: IFeatureOverride[] = [];
    const { managers, user, managesManagers, managesPeople } =
      await this.usersService.getSessionUser(currentUser.token);

    if (user?.organizationToken) {
      organization = await this.organizationsService.getByToken(
        user.organizationToken,
      );
      features = await this.featuresService.getOverrides(
        user.organizationToken,
      );
    }

    const impersonator = impersonatorUser
      ? await this.usersService.getByToken(impersonatorUser.token)
      : undefined;
    return {
      user,
      impersonator,
      organization,
      features,
      managesManagers,
      managesPeople,
      managers,
      needsRefresh,
    };
  }
}
