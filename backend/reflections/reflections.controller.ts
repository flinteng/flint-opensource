import { CurrentUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { ISessionUserSnapshot } from '@backend/auth/session_user';
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { EventSource } from '@shared/events';
import {
  GetReflectionResponse,
  ListReflectionsResponse,
  NewReflectionRequest,
  NewReflectionResponse,
  ReflectionToken,
  UpdateReflectionRequest,
  UpdateReflectionResponse,
  isReflectionToken,
} from '@shared/reflections';
import { CUSTOMER_USER_ROLES, UserRole, UserToken } from '@shared/types';

import { ReflectionsService } from './reflections.service';

@Controller('reflections')
@UseGuards(RolesGuard)
@Roles(...CUSTOMER_USER_ROLES, UserRole.SUPER)
export class ReflectionsController {
  constructor(private readonly reflectionsService: ReflectionsService) {}

  @Post()
  async new(
    @CurrentUser() user: ISessionUserSnapshot,
    @Body() request: NewReflectionRequest,
  ): Promise<NewReflectionResponse> {
    const response = await this.reflectionsService.new(user, request);
    if (!response) {
      throw new BadRequestException();
    }
    return response;
  }

  @Get(':token')
  async find(
    @CurrentUser() user: ISessionUserSnapshot,
    @Param('token') token: ReflectionToken,
  ): Promise<GetReflectionResponse> {
    if (!isReflectionToken(token)) {
      throw new BadRequestException();
    }
    const response = await this.reflectionsService.find(user, token);
    if (!response) {
      throw new NotFoundException();
    }
    return response;
  }

  @Put(':token')
  async update(
    @CurrentUser() user: ISessionUserSnapshot,
    @Param('token') token: ReflectionToken,
    @Body() request: UpdateReflectionRequest,
  ): Promise<UpdateReflectionResponse> {
    const response = await this.reflectionsService.update(
      user,
      token,
      request,
      EventSource.WEB,
    );
    if (!response) {
      throw new BadRequestException();
    }
    return {};
  }

  @Get()
  async list(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Query('userToken') targetUserToken?: UserToken,
  ): Promise<ListReflectionsResponse> {
    const reflections = await this.reflectionsService.receivedReflections(
      currentUser,
      targetUserToken ?? currentUser.token,
    );
    return { reflections };
  }
}
