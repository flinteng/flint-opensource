import { CurrentUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { ISessionUserSnapshot } from '@backend/auth/session_user';
import { UsersService } from '@backend/users/users.service';
import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { UpwardReviewToken } from '@shared/review-cycles';
import {
  CUSTOMER_ADMIN_ROLES,
  CUSTOMER_USER_ROLES,
  UserRole,
  UserToken,
} from '@shared/types';
import { isManagerOf } from '@shared/users';
import { In } from 'typeorm';

import { UpwardReviewsService } from './upward-reviews.service';

@Controller('upward-reviews')
@UseGuards(RolesGuard)
@Roles(...CUSTOMER_USER_ROLES, UserRole.SUPER)
export class UpwardReviewsController {
  constructor(
    private readonly upwardReviewsService: UpwardReviewsService,
    private readonly usersService: UsersService,
  ) {}

  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  @Post(':userToken/new')
  async createUpwardReview(@Param('userToken') userToken: UserToken) {
    await this.upwardReviewsService.createNewReview(userToken);
  }

  @Get(':upwardReview')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  async upwardReview(
    @Param('upwardReview') upwardReviewToken: UpwardReviewToken,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    const { access } = whoIs(currentUser);
    const upwardReview = await this.upwardReviewsService.findOne({
      where: {
        token: upwardReviewToken,
        organizationToken: access.organizationToken,
      },
      relations: {
        user: true,
        manager: true,
        approvedReports: true,
      },
    });

    if (!upwardReview) {
      throw new NotFoundException();
    }

    // TODO(james) This looks like an error. That is, directors and HR Admins should have access here as well
    if (
      access.user &&
      upwardReview.user.token !== access.user.token &&
      !isManagerOf(upwardReview.user, access.user.token)
    ) {
      throw new NotFoundException();
    }

    return upwardReview;
  }

  @Post(':upwardReviewToken/approvedReports')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async approveUpwardReviewReports(
    @Param('upwardReviewToken') upwardReviewToken: UpwardReviewToken,
    @Body('approvedReports') approvedReportsTokens: UserToken[],
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    const { access } = whoIs(currentUser);

    const [reports] = await this.usersService.findAndCount({
      where: {
        token: In(approvedReportsTokens),
        organizationToken: access.organizationToken,
      },
    });
    await this.upwardReviewsService.approveReports(
      upwardReviewToken,
      reports,
      access.user,
    );
  }
}

function whoIs(currentUser: ISessionUserSnapshot) {
  const isInternal =
    currentUser.role === UserRole.SUPER ||
    currentUser.role === UserRole.OPERATIONS;
  const isAdmin =
    currentUser.role === UserRole.ADMIN ||
    currentUser.role === UserRole.HR_ADMIN;
  const access = {
    organizationToken: isInternal ? undefined : currentUser.organizationToken,
    user: isInternal || isAdmin ? undefined : currentUser,
  };

  return {
    isInternal,
    isAdmin,
    access,
  };
}
