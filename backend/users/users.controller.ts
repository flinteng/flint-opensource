import { CurrentUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { ISessionUserSnapshot } from '@backend/auth/session_user';
import { FeaturesService } from '@backend/features/features.service';
import {
  BadRequestException,
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseArrayPipe,
  ParseBoolPipe,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  Res,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  CUSTOMER_ADMIN_ROLES,
  CUSTOMER_USER_ROLES,
  ENROLLED_CUSTOMER_USER_ROLES,
  FLINT_INTERNAL_USER_ROLES,
  FULL_ADMIN_ROLES,
  IOrganizationMember,
  IUser,
  OrganizationToken,
  UserMapItem,
  UserRole,
  UserToken,
} from '@shared/types';
import { isManagerOf } from '@shared/users';
import { Response } from 'express';
import { omit, pick } from 'lodash';
import { Equal, FindOptionsWhere, ILike, In } from 'typeorm';

import { UsersService } from './users.service';

@Controller('users')
@UseGuards(RolesGuard)
@Roles(...CUSTOMER_USER_ROLES, ...FLINT_INTERNAL_USER_ROLES)
@UseInterceptors(ClassSerializerInterceptor)
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly featuresService: FeaturesService,
  ) {}

  @Post()
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async create(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Body() userAttributes: Partial<IUser>,
  ) {
    if (
      currentUser.role !== UserRole.SUPER &&
      userAttributes.role === UserRole.SUPER
    ) {
      throw new BadRequestException();
    }
    const isSpecialRole =
      userAttributes.role === UserRole.SUPER ||
      userAttributes.role === UserRole.OPERATIONS;
    if (isSpecialRole) {
      // super and operations users can not have an organization
      delete userAttributes.organizationToken;
    } else if (!userAttributes.organizationToken) {
      throw new BadRequestException('Missing organizationToken');
    }
    return await this.usersService.insert(userAttributes);
  }

  @Post('admin/create')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async adminCreateUser(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Body('name') name: string,
    @Body('email') email: string,
    @Body('role') role: UserRole,
  ): Promise<IUser> {
    if (!name || !email || !role) {
      throw new BadRequestException();
    }

    return await this.usersService.adminCreateOrEnrollUser({
      name,
      email,
      role,
      organizationToken: currentUser.organizationToken,
    });
  }

  @Get('reports')
  async getTeamMembers(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Query('managerToken') managerToken?: UserToken,
  ): Promise<IUser[]> {
    return await this.usersService.getTeamMembers(currentUser, managerToken);
  }

  @Patch('me')
  async updateSelf(
    @Body() userAttributes: Partial<IUser>,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    const user = await this.usersService.getByToken(currentUser.token);
    if (!user) {
      throw new NotFoundException();
    }

    return await this.usersService.update(
      currentUser.token,
      pick(userAttributes, [
        'showSlackJournalEntryTour',
        'showSlackSuggestedEntryTour',
      ]),
    );
  }

  @Patch(':userToken')
  async update(
    @Param('userToken') userToken: UserToken,
    @Body() userAttributes: Partial<IUser>,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    const user = await this.usersService.getByToken(userToken);
    if (
      currentUser.token !== userToken &&
      !this.isOrgAdminOrInternal(user?.organizationToken, currentUser)
    ) {
      throw new NotFoundException();
    }

    const NON_UPDATEABLE_USER_PROPERTIES = [
      'token',
      'password',
      'organizationToken',
      'slackId',
    ];

    const USER_UPDATEABLE_USER_PROPERTIES = [
      'name',
      'email',
      'role',
      'githubLogin',
      'sendReportImpactCreatedNotifications',
      'sendReportImpactInactivityNotifications',
      'sendImpactFeedbackNotifications',
      'sendReportImpactFeedbackNotifications',
      'sendManagerWeeklyImpactTrackerSummary',
      'sendCreateImpactReminderNotifications',
    ];

    const filteredAttributes = FLINT_INTERNAL_USER_ROLES.includes(
      currentUser.role,
    )
      ? omit(userAttributes, NON_UPDATEABLE_USER_PROPERTIES)
      : pick(userAttributes, USER_UPDATEABLE_USER_PROPERTIES);

    const isSuper = currentUser.role === UserRole.SUPER;
    if (
      filteredAttributes?.role &&
      filteredAttributes.role === UserRole.SUPER &&
      !isSuper
    ) {
      throw new BadRequestException();
    }

    if (
      !FLINT_INTERNAL_USER_ROLES.includes(currentUser.role) &&
      filteredAttributes?.role &&
      !ENROLLED_CUSTOMER_USER_ROLES.includes(filteredAttributes.role)
    ) {
      throw new BadRequestException();
    }

    if (
      !FULL_ADMIN_ROLES.includes(currentUser.role) &&
      filteredAttributes?.role &&
      CUSTOMER_ADMIN_ROLES.includes(filteredAttributes.role)
    ) {
      throw new BadRequestException();
    }

    return await this.usersService.update(userToken, filteredAttributes);
  }

  @Put(':userToken/password')
  updatePassword(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('userToken') userToken: UserToken,
    @Body('password') password: string,
  ) {
    const canUpdatePassword =
      currentUser.token === userToken || currentUser.role === UserRole.SUPER;
    if (!password || !canUpdatePassword) {
      throw new BadRequestException();
    }

    return this.usersService.updatePassword(userToken, password);
  }

  @Delete(':userToken/firstLogin')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER)
  resetFirstLogin(@Param('userToken') userToken: UserToken) {
    return this.usersService.resetFirstLogin(userToken);
  }

  @Get('me')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES, UserRole.SUPER, UserRole.OPERATIONS)
  async self(
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ): Promise<{ user: IUser; manager?: IUser }> {
    const user = await this.usersService.getByToken(currentUser.token);
    if (!user) {
      throw new NotFoundException();
    }

    const manager = await this.usersService.getPrimaryManagerOf(currentUser);
    return { user, manager };
  }

  @Get(':userToken/profile')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES, UserRole.SUPER, UserRole.OPERATIONS)
  async getProfile(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('userToken') userToken: UserToken,
  ): Promise<{
    user: IUser;
    managesPeople: boolean;
    managesManagers: boolean;
    organizationMembers: IOrganizationMember[];
    managers: IUser[];
  }> {
    const profile = await this.usersService.getSessionUser(userToken);
    const isInternal = [UserRole.SUPER, UserRole.OPERATIONS].includes(
      currentUser.role,
    );
    if (
      !isInternal &&
      profile.user.organizationToken !== currentUser.organizationToken
    ) {
      throw new NotFoundException();
    }

    return profile;
  }

  @Get(':userToken')
  @Roles(...CUSTOMER_USER_ROLES, ...FLINT_INTERNAL_USER_ROLES)
  async userDetails(
    @Param('userToken') userToken: UserToken,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ): Promise<UserMapItem> {
    const user = await this.usersService.getByToken(userToken);
    if (!user) {
      throw new NotFoundException();
    }

    const isUser = userToken === currentUser.token;
    const isManager = isManagerOf(user, currentUser.token);
    const isInternalRequest = FLINT_INTERNAL_USER_ROLES.some(
      (role) => currentUser.role === role,
    );
    if (isUser || isManager || isInternalRequest) {
      return user;
    } else if (
      CUSTOMER_ADMIN_ROLES.includes(currentUser.role) &&
      user.organizationToken === currentUser.organizationToken
    ) {
      return user;
    } else if (user.organizationToken === currentUser.organizationToken) {
      return {
        token: user.token,
        managerTokens: user.managerTokens,
        managerToken: user.managerToken,
        name: user.name,
        slackImageUrl: user.slackImageUrl,
        organizationToken: user.organizationToken,
      } as UserMapItem;
    }

    throw new NotFoundException();
  }

  @Put(':userToken/primaryManager')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  updatePrimaryManager(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('userToken') userToken: UserToken,
    @Body('primaryManager') primaryManager: UserToken,
  ) {
    return this.usersService.updatePrimaryManager(
      userToken,
      primaryManager,
      currentUser.organizationToken,
    );
  }

  @Get(':organizationToken/admins')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER, UserRole.OPERATIONS)
  organizationAdmins(
    @Param('organizationToken') organizationToken: OrganizationToken,
  ): Promise<IUser[]> {
    return this.usersService.find({
      where: {
        organizationToken: Equal(organizationToken),
        role: In([UserRole.ADMIN, UserRole.HR_ADMIN]),
      },
    });
  }

  private isOrgAdminOrInternal(
    organizationToken: OrganizationToken,
    user: Pick<IUser, 'role' | 'organizationToken'>,
  ) {
    const isInternal = [UserRole.OPERATIONS, UserRole.SUPER].includes(
      user.role,
    );
    if (isInternal) {
      return true;
    }

    const isAdmin = CUSTOMER_ADMIN_ROLES.includes(user.role);
    if (isAdmin && organizationToken === user.organizationToken) {
      return true;
    }

    return false;
  }

  @Get()
  async search(
    @Query('skip', ParseIntPipe) skip: number,
    @Query('limit', ParseIntPipe) limit: number,
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Query('search') searchQuery?: string,
    @Query('organization') organizationToken?: OrganizationToken,
  ) {
    const roles = In(ENROLLED_CUSTOMER_USER_ROLES);
    let where: FindOptionsWhere<IUser> | Array<FindOptionsWhere<IUser>> = {
      organizationToken: currentUser.organizationToken,
      role: roles,
    };
    if (
      FLINT_INTERNAL_USER_ROLES.includes(currentUser.role) &&
      organizationToken
    ) {
      where.organizationToken = organizationToken;
    }
    if (searchQuery) {
      where = [
        { ...where, name: ILike(`%${searchQuery}%`) },
        { ...where, token: searchQuery as any },
      ];
    }

    return await this.usersService.findUsers(skip, limit, where);
  }

  @Get('select/search')
  /**
   * Used by client side SelectUser component to find users
   */
  selectUserSearch(
    @Query('limit', ParseIntPipe) limit: number,
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Query('search') query?: string,
    @Query('role') roleFilter?: UserRole,
    @Query('organization') organizationToken?: OrganizationToken,
    @Query('reportsOnly', ParseBoolPipe) reportsOnly = false,
    @Query('includeOnly', new ParseArrayPipe({ optional: true }))
    includeOnly?: UserToken[],
    @Query('forEnrollment', new ParseBoolPipe({ optional: true }))
    forEnrollment?: boolean,
  ) {
    let searchOrganizationToken = currentUser.organizationToken;
    if (
      FLINT_INTERNAL_USER_ROLES.includes(currentUser.role) &&
      organizationToken
    ) {
      searchOrganizationToken = organizationToken;
    }

    return this.usersService.selectUserSearch({
      limit,
      organizationToken: searchOrganizationToken,
      managerToken: reportsOnly ? currentUser.token : undefined,
      query,
      roleFilter,
      includeOnly,
      forEnrollment,
    });
  }

  @Post('search')
  @UseGuards(RolesGuard)
  @Roles(...FLINT_INTERNAL_USER_ROLES, ...CUSTOMER_ADMIN_ROLES)
  userSearch(
    @Body('skip', ParseIntPipe) skip: number,
    @Body('limit', ParseIntPipe) limit: number,
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Body('search') searchQuery?: string,
    @Body('organization') organizationToken?: OrganizationToken,
    @Body('role') userRole?: UserRole,
  ) {
    let where: FindOptionsWhere<IUser> | Array<FindOptionsWhere<IUser>> = {
      organizationToken: currentUser.organizationToken,
    };
    const isInternal = FLINT_INTERNAL_USER_ROLES.some(
      (role) => currentUser.role === role,
    );
    if (isInternal) {
      where = {
        organizationToken,
      };
      if (userRole) {
        where.role = userRole;
      }
    } else {
      where.role = In(ENROLLED_CUSTOMER_USER_ROLES);
    }

    if (searchQuery) {
      where = [
        { ...where, name: ILike(`%${searchQuery}%`) },
        { ...where, email: ILike(`%${searchQuery}%`) },
        { ...where, token: searchQuery as any },
      ];
    }

    return this.usersService.findUsers(skip, limit, where);
  }

  @Delete(':userToken')
  @Roles(UserRole.SUPER)
  remove(@Param('userToken') userToken: UserToken) {
    return this.usersService.delete(userToken);
  }

  @Get('export/list')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async exportUserList(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Res() res: Response,
  ) {
    const { name, contents } = await this.usersService.exportUserList(
      currentUser.organizationToken,
    );
    res.writeHead(200, {
      'Content-Type': 'application/octet-stream',
      'Content-Length': contents.byteLength,
      'Content-Disposition': `attachment; filename="${name}.xlsx"`,
    });
    res.end(contents);
  }
}
