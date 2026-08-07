import { CurrentUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { ISessionUserSnapshot } from '@backend/auth/session_user';
import { Controller, Param, Post, UseGuards } from '@nestjs/common';
import { CUSTOMER_ADMIN_ROLES, UserRole, UserToken } from '@shared/types';

import { DeactivationService } from './deactivation.service';

@Controller('deactivation')
export class DeactivationController {
  constructor(private readonly deactivationService: DeactivationService) {}

  @Post('users/:userToken')
  @UseGuards(RolesGuard)
  @Roles(UserRole.OPERATIONS, UserRole.SUPER, ...CUSTOMER_ADMIN_ROLES)
  deactivateUser(
    @Param('userToken') userToken: UserToken,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ): Promise<void> {
    return this.deactivationService.deactivateUser(
      userToken,
      currentUser.organizationToken,
    );
  }
}
