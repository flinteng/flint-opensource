import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import {
  Body,
  Controller,
  NotFoundException,
  Post,
  UseGuards,
} from '@nestjs/common';
import { OrganizationToken, UserRole } from '@shared/types';
import { IS_PRODUCTION } from '@web/common/const';

import { ActivityNotificationsService } from './activity_notifications.service';

@Controller('activity')
export class ActivityNotificationsController {
  constructor(
    private readonly activityNotificationsService: ActivityNotificationsService,
  ) {}

  @Post('sendActivityNotifications')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER, UserRole.OPERATIONS)
  sendActivityNotifications(
    @Body('organizationToken') organizationToken: OrganizationToken,
  ) {
    if (IS_PRODUCTION) {
      return new NotFoundException();
    }

    return this.activityNotificationsService.scheduleActivityNotifications(
      organizationToken,
    );
  }
}
