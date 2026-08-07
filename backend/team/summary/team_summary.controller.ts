import { AccessService } from '@backend/access/access.service';
import { CurrentUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { ICustomerUserSnapshot } from '@backend/auth/session_user';
import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ITeamMetricsResponse } from '@shared/teams';
import { CUSTOMER_USER_ROLES, UserToken } from '@shared/types';

import { TeamSummaryService } from './team_summary.service';

@Controller('team-summary')
@UseGuards(RolesGuard)
export class TeamSummaryController {
  constructor(
    private readonly teamSummaryService: TeamSummaryService,
    private readonly accessService: AccessService,
  ) {}

  @Get('/:userToken/summary')
  @Roles(...CUSTOMER_USER_ROLES)
  async teamSummary(
    @Param('userToken') userToken: UserToken,
    @CurrentUser() currentUser: ICustomerUserSnapshot,
  ): Promise<ITeamMetricsResponse> {
    await this.accessService.assertUserReadAccess(userToken, currentUser.token);
    return await this.teamSummaryService.getTeamSummary(
      userToken,
      currentUser.organizationToken,
    );
  }
}
