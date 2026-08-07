import { AccessService } from '@backend/access/access.service';
import { CurrentUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { ISessionUserSnapshot } from '@backend/auth/session_user';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { IChatCompletion } from '@shared/completions';
import { IImpact } from '@shared/impacts';
import {
  ICreatePerformanceSummary,
  ICreatePerformanceSummaryResponse,
  IPerformanceSummary,
  PerformanceSummaryToken,
} from '@shared/performance';
import {
  CUSTOMER_USER_ROLES,
  OrganizationToken,
  UserRole,
  UserToken,
} from '@shared/types';
import { Equal } from 'typeorm';

import { PerformanceService } from './performance.service';

@Controller('performance')
export class PerformanceController {
  constructor(
    private readonly performanceService: PerformanceService,
    private readonly accessService: AccessService,
  ) {}

  @Get(':userToken/entries')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER, UserRole.OPERATIONS, ...CUSTOMER_USER_ROLES)
  async performanceEntries(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('userToken') userToken: UserToken,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ): Promise<IImpact[]> {
    const isInternal = [UserRole.SUPER, UserRole.OPERATIONS].includes(
      currentUser.role,
    );
    if (!isInternal) {
      await this.accessService.assertUserReadAccess(
        userToken,
        currentUser.token,
      );
    }
    return await this.performanceService.getJournalEntries(
      userToken,
      startDate,
      endDate,
    );
  }

  @Post(':userToken/summaries/response')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER, UserRole.OPERATIONS, ...CUSTOMER_USER_ROLES)
  async generatePerformanceSummary(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('userToken') userToken: UserToken,
    @Body('prompt') prompt: string,
    @Body('entriesJson') entriesJson: string,
  ): Promise<IChatCompletion> {
    const isInternal = [UserRole.SUPER, UserRole.OPERATIONS].includes(
      currentUser.role,
    );
    if (!isInternal) {
      await this.accessService.assertUserReadAccess(
        userToken,
        currentUser.token,
      );
    }
    return await this.performanceService.generatePerformanceSummary(
      userToken,
      prompt,
      entriesJson,
    );
  }

  @Post('summaries')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER, UserRole.OPERATIONS, ...CUSTOMER_USER_ROLES)
  async createPerformanceSummary(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Body('summary') summary: ICreatePerformanceSummary,
    @Body('responses') responses: ICreatePerformanceSummaryResponse[],
  ): Promise<IPerformanceSummary> {
    const isInternal = [UserRole.SUPER, UserRole.OPERATIONS].includes(
      currentUser.role,
    );
    if (!isInternal) {
      await this.accessService.assertUserReadAccess(
        summary.userToken,
        currentUser.token,
      );
    }

    return await this.performanceService.createPerformanceSummary(
      summary,
      responses,
      isInternal,
    );
  }

  @Get('summaries')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER, UserRole.OPERATIONS, ...CUSTOMER_USER_ROLES)
  summaries(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Query('organization') organizationToken?: OrganizationToken,
  ): Promise<IPerformanceSummary[]> {
    return this.performanceService.findSummaries(
      currentUser,
      organizationToken,
    );
  }

  @Get('summaries/:performanceSummaryToken')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER, UserRole.OPERATIONS, ...CUSTOMER_USER_ROLES)
  async summary(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('performanceSummaryToken')
    performanceSummaryToken: PerformanceSummaryToken,
  ): Promise<IPerformanceSummary> {
    const summary = await this.performanceService.findOne({
      where: { token: Equal(performanceSummaryToken) },
      relations: {
        user: true,
        responses: {
          completion: true,
        },
      },
    });
    const isInternal = [UserRole.SUPER, UserRole.OPERATIONS].includes(
      currentUser.role,
    );
    if (!isInternal) {
      await this.accessService.assertUserReadAccess(
        summary.user.token,
        currentUser.token,
      );
    }

    return summary;
  }

  @Put('summaries/:performanceSummaryToken/hidden')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER, UserRole.OPERATIONS, ...CUSTOMER_USER_ROLES)
  async hidePerformanceSummary(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('performanceSummaryToken')
    performanceSummaryToken: PerformanceSummaryToken,
  ) {
    const summary = await this.performanceService.findOne({
      where: { token: Equal(performanceSummaryToken) },
      relations: {
        user: true,
        responses: {
          completion: true,
        },
      },
    });
    const isInternal = [UserRole.SUPER, UserRole.OPERATIONS].includes(
      currentUser.role,
    );
    if (!isInternal) {
      await this.accessService.assertUserReadAccess(
        summary.user.token,
        currentUser.token,
      );
    }

    await this.performanceService.hideSummary(
      currentUser,
      performanceSummaryToken,
    );
  }

  @Delete('summaries/:performanceSummaryToken/hidden')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER, UserRole.OPERATIONS)
  async revealPerformanceSummary(
    @Param('performanceSummaryToken')
    performanceSummaryToken: PerformanceSummaryToken,
  ) {
    await this.performanceService.revealSummary(performanceSummaryToken);
  }
}
