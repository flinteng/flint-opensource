import { CurrentUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { ISessionUserSnapshot } from '@backend/auth/session_user';
import {
  DEFAULT_TIMEZONE,
  createDailyCronAt,
} from '@backend/common/scheduling';
import { ScheduledJob } from '@backend/scheduler/ScheduledJob';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  AddEnrolledManagerRequest,
  AddEnrolledManagerResponse,
  CreateNextReflectionEventResponse,
  GetReflectionConfigurationResponse,
  ReflectionScheduleEventToken,
  RemoveEnrolledManagerResponse,
  SendReflectionDraftsResponse,
  SendReflectionTasksResponse,
  SetReflectionsEnabledRequest,
  SetReflectionsEnabledResponse,
  UpdateScheduledEventRequest,
  UpdateScheduledEventResponse,
} from '@shared/reflections';
import { CUSTOMER_USER_ROLES, UserRole, UserToken } from '@shared/types';
import { IS_PRODUCTION } from '@web/common/const';
import { parse } from 'date-fns';

import { ReflectionConfigurationService } from './reflection_configuration.service';
import { ReflectionScheduler } from './reflection_scheduler';

@Controller('reflection-configuration')
@UseGuards(RolesGuard)
@Roles(...CUSTOMER_USER_ROLES, UserRole.SUPER)
export class ReflectionConfigurationController {
  constructor(
    private readonly reflectionConfigurationService: ReflectionConfigurationService,
    private readonly reflectionScheduler: ReflectionScheduler,
  ) {}

  @Get()
  async get(
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ): Promise<GetReflectionConfigurationResponse> {
    const response = await this.reflectionConfigurationService.get(currentUser);
    if (!response) {
      throw new BadRequestException();
    }
    return response;
  }

  @Put()
  async setReflectionsEnabled(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Body() request: SetReflectionsEnabledRequest,
  ): Promise<SetReflectionsEnabledResponse> {
    const response =
      await this.reflectionConfigurationService.setReflectionsEnabled(
        currentUser,
        request,
      );
    if (!response) {
      throw new BadRequestException();
    }
    return response;
  }

  @Post('enrollment')
  async addEnrolledManager(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Body() request: AddEnrolledManagerRequest,
  ): Promise<AddEnrolledManagerResponse> {
    const response =
      await this.reflectionConfigurationService.addEnrolledManager(
        currentUser,
        request,
      );
    if (!response) {
      throw new BadRequestException();
    }
    return response;
  }

  @Delete('enrollment/:token')
  async removeEnrolledManager(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('token') userToken: UserToken,
  ): Promise<RemoveEnrolledManagerResponse> {
    const response =
      await this.reflectionConfigurationService.removeEnrolledManager(
        currentUser,
        userToken,
      );
    if (!response) {
      throw new BadRequestException();
    }
    return response;
  }

  @Post('event/create')
  async createNextReflection(
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ): Promise<CreateNextReflectionEventResponse> {
    return await this.reflectionConfigurationService.createNextEvent(
      currentUser,
    );
  }

  @Put('event/:token')
  async updateScheduledEvent(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('token') token: ReflectionScheduleEventToken,
    @Body() request: UpdateScheduledEventRequest,
  ): Promise<UpdateScheduledEventResponse> {
    const response =
      await this.reflectionConfigurationService.updateScheduledEvent(
        currentUser,
        token,
        request,
      );
    if (!response) {
      throw new BadRequestException();
    }
    return response;
  }

  @Delete('event/:token')
  async deleteEvent(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('token') token: ReflectionScheduleEventToken,
  ): Promise<void> {
    const response = await this.reflectionConfigurationService.deleteEvent(
      currentUser,
      token,
    );
    if (!response) {
      throw new BadRequestException();
    }
  }

  @Get('/reconcile')
  async reconcileReflectionSchedule(
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ): Promise<void> {
    if (IS_PRODUCTION) {
      throw new NotFoundException();
    }
    await this.reflectionConfigurationService.reconcileReflectionSchedule(
      currentUser.organizationToken,
    );
  }

  @Post('send-drafts/:token')
  async sendDraft(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('token') token: ReflectionScheduleEventToken,
  ): Promise<SendReflectionDraftsResponse> {
    const response = await this.reflectionScheduler.sendDrafts(
      currentUser.organizationToken,
      token,
    );
    if (!response) {
      throw new BadRequestException();
    }
    return response;
  }

  @Post('send-tasks/:token')
  async sendTasks(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('token') token: ReflectionScheduleEventToken,
  ): Promise<SendReflectionTasksResponse> {
    const response = await this.reflectionScheduler.sendTasks(
      currentUser.organizationToken,
      token,
    );
    if (!response) {
      throw new BadRequestException();
    }
    return response;
  }

  @Get('send-now')
  async sendReflectionNow(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Query('managerToken') managerToken: UserToken,
    @Query('start') startDateStr?: string,
    @Query('end') endDateStr?: string,
  ): Promise<void> {
    if (currentUser.role !== UserRole.SUPER) {
      return null;
    }
    const now = new Date();
    const startDate = startDateStr
      ? parse(startDateStr, 'yyyy-MM-dd', new Date())
      : new Date(now.getFullYear(), now.getMonth(), 1);
    const endDate = endDateStr
      ? parse(endDateStr, 'yyyy-MM-dd', new Date())
      : new Date(now.getFullYear(), now.getMonth() + 1, 0);
    startDate.setHours(0, 0, 0, 0);
    endDate.setHours(11, 59, 59, 999);

    const response =
      await this.reflectionConfigurationService.sendReflectionNow(
        managerToken,
        startDate,
        endDate,
      );
    if (!response) {
      throw new BadRequestException();
    }
  }

  @ScheduledJob({
    cron: createDailyCronAt(13),
    tz: DEFAULT_TIMEZONE,
  })
  async sendImpactFeedbackReminders() {
    await this.reflectionScheduler.sendTaskReminders();
  }

  /**
   * Endpoint is intended for manual testing purposes only
   */
  @Get('notifications/sendTaskReminders')
  async sendTaskReminders(@CurrentUser() currentUser: ISessionUserSnapshot) {
    if (currentUser.role !== UserRole.SUPER || IS_PRODUCTION) {
      throw new NotFoundException();
    }
    await this.reflectionScheduler.sendTaskReminders();
  }
}
