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
import { PeerReviewToken } from '@shared/review-cycles';
import { CUSTOMER_USER_ROLES, UserRole, UserToken } from '@shared/types';
import { isManagerOf } from '@shared/users';
import { In } from 'typeorm';

import { PeerReviewsService } from './peer-reviews.service';

@Controller('peer-reviews')
@UseGuards(RolesGuard)
@Roles(...CUSTOMER_USER_ROLES, UserRole.SUPER)
export class PeerReviewsController {
  constructor(
    private readonly peerReviewsService: PeerReviewsService,
    private readonly usersService: UsersService,
  ) {}

  @Post(':userToken/new')
  async createNewReview(@Param('userToken') userToken: UserToken) {
    await this.peerReviewsService.createNewReview(userToken);
  }

  @Get(':peerReview')
  async get(
    @Param('peerReview') peerReviewToken: PeerReviewToken,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    const { access } = whoIs(currentUser);
    const peerReview = await this.peerReviewsService.findOne({
      where: {
        token: peerReviewToken,
        organizationToken: access.organizationToken,
      },
      relations: {
        user: true,
        approvedPeers: true,
        selectedPeers: true,
      },
    });

    if (!peerReview) {
      throw new NotFoundException();
    }

    // TODO(james) This looks like an error. That is, directors and HR Admins should have access here as well
    if (
      access.user &&
      peerReview.user.token !== access.user.token &&
      !isManagerOf(peerReview.user, access.user.token)
    ) {
      throw new NotFoundException();
    }

    return peerReview;
  }

  @Post(':peerReviewToken/selectedPeers')
  async selectPeers(
    @Param('peerReviewToken') peerReviewToken: PeerReviewToken,
    @Body('selectedPeers') selectedPeerTokens: UserToken[],
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    const { access } = whoIs(currentUser);
    const [peers] = await this.usersService.findAndCount({
      where: {
        token: In(selectedPeerTokens),
        organizationToken: access.organizationToken,
      },
    });
    await this.peerReviewsService.selectPeers(
      peerReviewToken,
      peers,
      access.user,
    );
  }

  @Post(':peerReviewToken/approvedPeers')
  async approvePeers(
    @Param('peerReviewToken') peerReviewToken: PeerReviewToken,
    @Body('approvedPeers') approvedPeerTokens: UserToken[],
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    const { access } = whoIs(currentUser);

    const [peers] = await this.usersService.findAndCount({
      where: {
        token: In(approvedPeerTokens),
        organizationToken: access.organizationToken,
      },
    });
    await this.peerReviewsService.approvePeers(
      peerReviewToken,
      peers,
      access.user,
    );
  }

  @Post(':peerReviewToken/modifyPeers')
  async modifyPeers(
    @Param('peerReviewToken') peerReviewToken: PeerReviewToken,
    @Body('approvedPeers') approvedPeerTokens: UserToken[],
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    const { access } = whoIs(currentUser);

    const [peers] = await this.usersService.findAndCount({
      where: {
        token: In(approvedPeerTokens),
        organizationToken: access.organizationToken,
      },
    });
    await this.peerReviewsService.modifyPeers(
      peerReviewToken,
      peers,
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
