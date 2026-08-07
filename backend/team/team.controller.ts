import { CurrentUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { ISessionUserSnapshot } from '@backend/auth/session_user';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { GetManagersResponse, TeamSource } from '@shared/teams';
import {
  CUSTOMER_ADMIN_ROLES,
  CUSTOMER_USER_ROLES,
  ExistingTeamResolution,
  ITeam,
  TeamToken,
  UserMapItem,
  UserRole,
  UserToken,
} from '@shared/types';

import { TeamService } from './team.service';

@Controller('teams')
export class TeamController {
  constructor(private readonly teamService: TeamService) {}

  @Get('picker-managers')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  teamPickerManagers(
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ): Promise<UserMapItem[]> {
    return this.teamService.getTeamPickerManagers(currentUser);
  }

  @Get('teams/me')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  teamsManagedByMe(
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ): Promise<ITeam[]> {
    if (currentUser.role === UserRole.HR_ADMIN) {
      return this.teamService.getTeams(currentUser.organizationToken);
    }

    return this.teamService.getTeamsManagedBy(
      currentUser.token,
      currentUser.organizationToken,
    );
  }

  @Get()
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  teams(@CurrentUser() currentUser: ISessionUserSnapshot): Promise<ITeam[]> {
    return this.teamService.getTeams(currentUser.organizationToken);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  createTeam(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Body('managerToken') managerToken: UserToken,
    @Body('hrbpToken') hrbpToken: UserToken,
    @Body('memberTokens') memberTokens: UserToken[],
    @Body('existingTeamResolutions')
    existingTeamResolutions: Record<UserToken, ExistingTeamResolution>,
    @Body('name') name?: string,
  ) {
    return this.teamService.createTeam(
      currentUser.organizationToken,
      managerToken,
      hrbpToken ?? null,
      memberTokens,
      existingTeamResolutions,
      TeamSource.MANUAL,
      name,
    );
  }

  @Get('managers')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async getManagers(
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ): Promise<GetManagersResponse> {
    return await this.teamService.getManagers(currentUser);
  }

  @Patch(':teamToken')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  updateTeam(
    @Param('teamToken') teamToken: TeamToken,
    @Body('managerToken') managerToken: UserToken,
    @Body('hrbpToken') hrbpToken: UserToken,
    @Body('memberTokens') memberTokens: UserToken[],
    @Body('existingTeamResolutions')
    existingTeamResolutions: Record<UserToken, ExistingTeamResolution>,
    @Body('name') name: string,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    return this.teamService.updateTeam(
      teamToken,
      managerToken,
      hrbpToken ?? null,
      memberTokens,
      existingTeamResolutions,
      name,
      currentUser.organizationToken,
    );
  }

  @Delete(':teamToken')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  deleteTeam(
    @Param('teamToken') teamToken: TeamToken,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    return this.teamService.deleteTeam(
      teamToken,
      currentUser.organizationToken,
    );
  }

  @Get(':teamToken')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  getTeam(
    @Param('teamToken') teamToken: TeamToken,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    return this.teamService.getByToken(
      teamToken,
      currentUser.organizationToken,
    );
  }

  @Put(':userToken/manager')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  assignManager(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('userToken') userToken: UserToken,
    @Body('managerToken') managerToken?: UserToken,
    @Body('managerTokens') managerTokens?: UserToken[],
  ) {
    // Handle backwards compatibility.
    if (!managerTokens) {
      managerTokens = managerToken ? [managerToken] : [];
    }

    return this.teamService.assignManager(
      userToken,
      managerTokens,
      currentUser.organizationToken,
    );
  }
}
