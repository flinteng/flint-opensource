import { CurrentUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { ICustomerUserSnapshot } from '@backend/auth/session_user';
import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ITeamMetrics, TeamMetrics, UserMetrics } from '@shared/analytics';
import { ITeam, IUser, TeamToken, UserRole } from '@shared/types';

import { AnalyticsService } from './analytics.service';

@Controller('analytics')
@UseGuards(RolesGuard)
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('/overview')
  @Roles(UserRole.HR_ADMIN)
  overviewAnalytics(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Query('team') teamToken?: TeamToken,
  ): Promise<ITeamMetrics> {
    return this.analyticsService.generateOverviewMetrics(
      currentUser.organizationToken,
      teamToken,
    );
  }

  @Get('/team')
  @Roles(UserRole.HR_ADMIN)
  teamAnalytics(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Query('team') teamToken?: TeamToken,
  ): Promise<{ teamMetrics: TeamMetrics; teams: ITeam[] }> {
    return this.analyticsService.generateTeamMetrics(
      currentUser.organizationToken,
      teamToken,
    );
  }

  @Get('/individual')
  @Roles(UserRole.HR_ADMIN)
  individualAnalytics(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Query('team') teamToken?: TeamToken,
  ): Promise<{ userMetrics: UserMetrics; users: IUser[]; teams: ITeam[] }> {
    return this.analyticsService.generateIndividualMetrics(
      currentUser.organizationToken,
      teamToken,
    );
  }
}
