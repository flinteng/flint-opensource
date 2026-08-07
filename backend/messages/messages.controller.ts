import { CurrentUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { ISessionUserSnapshot } from '@backend/auth/session_user';
import {
  BadRequestException,
  Body,
  Controller,
  Post,
  UseGuards,
} from '@nestjs/common';
import { SendMessageRequest } from '@shared/messages';
import { CUSTOMER_ADMIN_ROLES } from '@shared/types';

import { MessagesService } from './messages.service';

@Controller('messages')
@UseGuards(RolesGuard)
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Post()
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async sendMessage(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Body() request: SendMessageRequest,
  ) {
    const result = await this.messagesService.sendMessage(currentUser, request);
    if (!result) {
      throw new BadRequestException();
    }
    return result;
  }
}
