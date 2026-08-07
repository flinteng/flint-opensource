import { CurrentUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { ISessionUserSnapshot } from '@backend/auth/session_user';
import { Controller, Get, UseGuards } from '@nestjs/common';
import { CUSTOMER_USER_ROLES } from '@shared/types';

import { OnaService } from './ona.service';

@Controller('ona')
@UseGuards(RolesGuard)
@Roles(...CUSTOMER_USER_ROLES)
export class OnaController {
  constructor(private readonly onaService: OnaService) {}

  @Get('suggested_collaborators')
  getSuggestedCollaborators(@CurrentUser() currentUser: ISessionUserSnapshot) {
    return this.onaService.getSuggestedCollaborators(currentUser.token);
  }
}
