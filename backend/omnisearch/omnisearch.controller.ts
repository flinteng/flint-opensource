import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { OrganizationsService } from '@backend/organizations/organizations.service';
import { UsersService } from '@backend/users/users.service';
import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import {
  CUSTOMER_USER_ROLES,
  IOrganization,
  IUser,
  UserRole,
} from '@shared/types';
import { uniqBy } from 'lodash';
import { Equal, ILike, In } from 'typeorm';

@Controller('omnisearch')
export class OmnisearchController {
  constructor(
    private readonly organizationsService: OrganizationsService,
    private readonly usersService: UsersService,
  ) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER, UserRole.OPERATIONS)
  async omnisearch(
    @Body('query') query: string,
  ): Promise<Array<IUser | IOrganization>> {
    const results: Array<IUser | IOrganization> = [];

    const exactMatchUsers = await this.usersService.find({
      where: [{ token: Equal(query as any), role: In(CUSTOMER_USER_ROLES) }],
      take: 5,
    });
    if (exactMatchUsers.length > 0) {
      return exactMatchUsers;
    }

    const exactMatchOrgs = await this.organizationsService.find({
      where: [{ token: Equal(query as any) }],
      take: 5,
    });
    if (exactMatchOrgs.length > 0) {
      return exactMatchOrgs;
    }

    const startsWithOrgs = await this.organizationsService.find({
      where: { name: ILike(`${query}%`) },
      order: {
        name: 'ASC',
      },
      take: 20,
    });
    if (startsWithOrgs.length > 0) {
      results.push(...startsWithOrgs);
    }
    if (results.length >= 20) {
      return uniqAndLimit(results);
    }

    const startsWithUsers = await this.usersService.find({
      where: [
        {
          name: ILike(`${query}%`),
          role: In([...CUSTOMER_USER_ROLES, UserRole.INACTIVE]),
        },
        {
          email: ILike(`${query}%`),
          role: In([...CUSTOMER_USER_ROLES, UserRole.INACTIVE]),
        },
      ],
      relations: {
        organization: true,
      },
      order: {
        name: 'ASC',
      },
      take: 20,
    });
    if (startsWithUsers.length > 0) {
      results.push(...startsWithUsers);
    }
    if (results.length >= 20) {
      return uniqAndLimit(results);
    }

    const matchesOrgs = await this.organizationsService.find({
      where: { name: ILike(`%${query}%`) },
      order: {
        name: 'ASC',
      },
      take: 20,
    });
    if (matchesOrgs.length > 0) {
      results.push(...matchesOrgs);
    }
    if (results.length >= 20) {
      return uniqAndLimit(results);
    }

    const matchesUsers = await this.usersService.find({
      where: [
        { name: ILike(`%${query}%`), role: In(CUSTOMER_USER_ROLES) },
        { email: ILike(`%${query}%`), role: In(CUSTOMER_USER_ROLES) },
      ],
      relations: {
        organization: true,
      },
      order: {
        name: 'ASC',
      },
      take: 20,
    });
    if (matchesUsers.length > 0) {
      results.push(...matchesUsers);
    }

    return uniqAndLimit(results);
  }
}

const uniqAndLimit = (
  results: Array<IUser | IOrganization>,
): Array<IUser | IOrganization> => uniqBy(results, 'token').slice(0, 20);
