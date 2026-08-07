import { CurrentUser } from '@backend/auth/current-user.decorator';
import { ISessionUserSnapshot } from '@backend/auth/session_user';
import { Body, Controller, Post, Req } from '@nestjs/common';
import { IEvent } from '@shared/events';
import { Request } from 'express';

import { EventsService } from './events.service';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  async record(
    @Body() event: Partial<IEvent>,
    @Req() req: Request,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    await this.eventsService.record({
      ...event,
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
      userToken: currentUser?.token,
      organizationToken: currentUser?.organizationToken,
    });
  }
}
