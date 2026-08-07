import { CurrentUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { ICustomerUserSnapshot } from '@backend/auth/session_user';
import { ParseTokenPipe } from '@backend/common/generateToken';
import { Organization } from '@backend/organizations/organization.entity';
import { OrganizationsService } from '@backend/organizations/organizations.service';
import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseBoolPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  IAlignmentIndicator,
  IAlignmentSettings,
  TeamAlignmentIndicators,
} from '@shared/alignment';
import {
  CUSTOMER_ADMIN_ROLES,
  CUSTOMER_USER_ROLES,
  FLINT_INTERNAL_USER_ROLES,
  IUser,
  OrganizationToken,
  UserToken,
} from '@shared/types';

import { AlignmentService } from './alignment.service';
import { AlignmentEnrollmentService } from './alignment_enrollment.service';
import { AlignmentSettingsService } from './settings/alignment.settings.service';

@Controller('alignment')
@UseGuards(RolesGuard)
export class AlignmentController {
  constructor(
    private readonly organizationsService: OrganizationsService,
    private readonly alignmentService: AlignmentService,
    private readonly alignmentEnrollmentService: AlignmentEnrollmentService,
    private readonly alignmentSettingsService: AlignmentSettingsService,
  ) {}

  @Get('/enabled')
  @Roles(...CUSTOMER_USER_ROLES)
  async alignmentEnabled(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
  ): Promise<boolean> {
    return await this.alignmentEnrollmentService.alignmentEnabled(currentUser);
  }

  @Get('settings')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  alignmentSettings(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
  ): Promise<IAlignmentSettings> {
    return this.alignmentSettingsService.getSettings(
      currentUser.organizationToken,
    );
  }

  @Put('settings')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  updateAlignmentSettings(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Body() settings: IAlignmentSettings,
  ): Promise<IAlignmentSettings> {
    return this.alignmentSettingsService.updateSettings(
      currentUser.organizationToken,
      settings,
    );
  }

  @Get('/user/:userToken')
  @Roles(...CUSTOMER_USER_ROLES)
  async alignmentIndicators(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('userToken') userToken: UserToken,
  ): Promise<IAlignmentIndicator[]> {
    return await this.alignmentService.getAlignmentIndicators(
      currentUser,
      userToken,
    );
  }

  @Get('/team/:userToken')
  @Roles(...CUSTOMER_USER_ROLES)
  async teamAlignmentIndicators(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('userToken') userToken: UserToken,
  ): Promise<TeamAlignmentIndicators> {
    return await this.alignmentService.teamAlignmentIndicators(
      currentUser,
      userToken,
    );
  }

  @Post('/organization/:organizationToken/refresh')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async scheduleAlignmentIndicatorUpdates(
    @Param('organizationToken', ParseTokenPipe(Organization))
    organizationToken: OrganizationToken,
  ): Promise<void> {
    const organization = await this.organizationsService.getByToken(
      organizationToken,
    );
    if (!organization) {
      throw new NotFoundException();
    }
    await this.alignmentService.scheduleAlignmentIndicatorUpdates(organization);
  }

  @Get('enrolled')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  enrolledUsers(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
  ): Promise<IUser[]> {
    return this.alignmentEnrollmentService.getEnrolledUsers(
      currentUser.organizationToken,
    );
  }

  @Post('enrolled')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async addEnrolledUsers(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Body('userToken') userToken: UserToken,
    @Body('includeTeam', ParseBoolPipe) includeTeam: boolean,
  ) {
    return await this.alignmentEnrollmentService.enrollUsers(
      currentUser.organizationToken,
      userToken,
      includeTeam,
    );
  }

  @Delete('enrolled/:userToken')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  deleteEnrolledUser(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('userToken') userToken: UserToken,
  ) {
    return this.alignmentEnrollmentService.deleteUserEnrollment(
      currentUser.organizationToken,
      userToken,
    );
  }

  @Post('onboard')
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async onboardNewUsers(@CurrentUser() currentUser: ICustomerUserSnapshot) {
    await this.alignmentEnrollmentService.onboardNewUsers(
      currentUser.organizationToken,
    );
    return {};
  }
}
