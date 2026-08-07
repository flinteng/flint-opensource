import { ImpersonatorUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import {
  BadRequestException,
  Controller,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ScheduledEventToken } from '@shared/scheduled_event';
import { CUSTOMER_ADMIN_ROLES, IUser } from '@shared/types';

import { ScheduledEventsService } from './scheduled_events.service';

@Controller('scheduled-events')
export class ScheduledEventsController {
  constructor(
    private readonly scheduledEventsService: ScheduledEventsService,
  ) {}

  @Post(':scheduledEventToken')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async processScheduledEvent(
    @Param('scheduledEventToken') scheduledEventToken: ScheduledEventToken,
    @ImpersonatorUser() impersonator: IUser,
  ) {
    if (process.env.NODE_ENV === 'production' || !impersonator) {
      throw new BadRequestException();
    }

    const scheduledEvent = await this.scheduledEventsService.get(
      scheduledEventToken,
    );
    if (!scheduledEvent) {
      throw new BadRequestException();
    }

    await this.scheduledEventsService.processScheduledEvent(scheduledEvent);
  }
}
