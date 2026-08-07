import { CurrentUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { ISessionUserSnapshot } from '@backend/auth/session_user';
import {
  DEFAULT_TIMEZONE,
  createDailyCronAt,
} from '@backend/common/scheduling';
import { SynchronizeUsersScheduler } from '@backend/job_queues/SynchronizeUsersScheduler';
import { OrganizationsService } from '@backend/organizations/organizations.service';
import { ScheduledJob } from '@backend/scheduler/ScheduledJob';
import {
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  FLINT_INTERNAL_USER_ROLES,
  OrganizationToken,
  UserRole,
} from '@shared/types';
import { WorkdayFakePayloadToken } from '@shared/workday';

import { UserSyncingService } from './user_syncing.service';

@Controller('user-syncing')
@UseGuards(RolesGuard)
@Roles(...FLINT_INTERNAL_USER_ROLES)
export class UserSyncingController {
  constructor(
    private readonly organizationsService: OrganizationsService,
    private readonly userSyncingService: UserSyncingService,
    private readonly synchronizeUsersScheduler: SynchronizeUsersScheduler,
  ) {}

  @ScheduledJob({
    cron: createDailyCronAt(6),
    tz: DEFAULT_TIMEZONE,
  })
  async synchronizeOrganizationUsers() {
    return await this.userSyncingService.synchronizeOrganizations();
  }

  @Post('/:organizationToken/sync/users')
  @UseGuards(RolesGuard)
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  syncOrganizationUsers(
    @Param('organizationToken') organizationToken: OrganizationToken,
  ) {
    return this.userSyncingService.synchronizeUsers(organizationToken);
  }

  @Post('/:organizationToken/sync/workday/:workdayFakePayloadToken')
  @UseGuards(RolesGuard)
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async syncWithWorkday(
    @Param('organizationToken') organizationToken: OrganizationToken,
    @Param('workdayFakePayloadToken') fakePayloadToken: WorkdayFakePayloadToken,
  ) {
    await this.userSyncingService.synchronizedUsersWithWorkday(
      organizationToken,
      fakePayloadToken,
    );
    return {};
  }

  @Get('/sync/users/status')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async getSyncUsersStatus(@CurrentUser() currentUser: ISessionUserSnapshot) {
    const { userSynchronizationJob } =
      await this.organizationsService.getByToken(currentUser.organizationToken);
    if (!userSynchronizationJob) {
      throw new NotFoundException();
    }

    const job = await this.synchronizeUsersScheduler.getJob(
      userSynchronizationJob,
    );
    return { status: await job.getState() };
  }
}
