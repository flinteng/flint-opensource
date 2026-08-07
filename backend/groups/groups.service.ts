import { TransactionalEntityManager } from '@backend/common/typeorm';
import { UsersService } from '@backend/users/users.service';
import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { GroupToken } from '@shared/groups';
import { mapByToken } from '@shared/mapByToken';
import { OrganizationToken, UserToken } from '@shared/types';
import { Equal, In, Repository } from 'typeorm';

import { Group } from './group.entity';

@Injectable()
export class GroupsService {
  constructor(
    @InjectRepository(Group)
    private readonly groups: Repository<Group>,
    private readonly usersService: UsersService,
  ) {}

  async getUsers(groupToken: GroupToken) {
    const group = await this.groups.findOne({
      where: { token: groupToken },
      relations: { includedUsers: true },
    });
    return group.includedUsers;
  }

  containsUser(groupToken: GroupToken, userToken: UserToken) {
    return this.groups.exist({
      where: { token: groupToken, includedUsers: { token: Equal(userToken) } },
      relations: { includedUsers: true },
    });
  }

  async containsUsers(
    groupToken: GroupToken,
    userTokens: UserToken[],
  ): Promise<Record<UserToken, boolean>> {
    if (userTokens.length === 0) {
      return {};
    }
    const group = await this.groups.findOne({
      where: { token: groupToken, includedUsers: { token: In(userTokens) } },
      relations: { includedUsers: true },
    });

    const membership: Record<UserToken, boolean> = {};
    for (const userToken of userTokens) {
      membership[userToken] = false;
    }
    if (!group) {
      return membership;
    }

    for (const user of group.includedUsers) {
      membership[user.token] = true;
    }

    return membership;
  }

  async create(organizationToken: OrganizationToken) {
    const token = Group.generateToken();
    await this.groups.insert({
      token,
      organizationToken,
    });
    return await this.groups.findOne({
      where: {
        token,
      },
    });
  }

  async addUser(groupToken: GroupToken, userToken: UserToken) {
    const group = await this.groups.findOne({
      where: {
        token: groupToken,
      },
      relations: {
        includedUsers: true,
      },
    });
    const userExists = group.includedUsers.some(
      (user) => user.token === userToken,
    );
    if (!userExists) {
      const user = await this.usersService.getByToken(userToken);
      if (user?.organizationToken !== group.organizationToken) {
        throw new BadRequestException();
      }

      group.includedUsers.push(user);
      await this.groups.save(group);

      return user;
    }
  }

  async deleteUser(
    groupToken: GroupToken,
    userToken: UserToken,
    transactionalEntityManager?: TransactionalEntityManager,
  ) {
    const groupRepository =
      transactionalEntityManager?.getRepository(Group) ?? this.groups;
    const group = await groupRepository.findOne({
      where: {
        token: groupToken,
      },
      relations: {
        includedUsers: true,
      },
    });
    group.includedUsers = group.includedUsers.filter(
      (user) => user.token !== userToken,
    );
    await groupRepository.save(group);

    return group;
  }

  async addTeam(groupToken: GroupToken, managerToken: UserToken) {
    const group = await this.groups.findOne({
      where: {
        token: groupToken,
      },
      relations: {
        includedUsers: true,
      },
    });
    const includedUsersMap = mapByToken(group.includedUsers);
    const members = await this.usersService.getSubOrganizationMembers(
      managerToken,
      group.organizationToken,
    );
    const newMembers = members.filter(
      (member) => !includedUsersMap.has(member.token),
    );
    const userTokensToInclude = newMembers.map((member) => member.token);
    if (!includedUsersMap.has(managerToken)) {
      userTokensToInclude.push(managerToken);
    }
    if (userTokensToInclude.length === 0) {
      return [];
    }

    const newIncludedUsers = await this.usersService.findAllByTokens(
      userTokensToInclude,
    );
    group.includedUsers = group.includedUsers.concat(newIncludedUsers);
    await this.groups.save(group);
    return newIncludedUsers;
  }
}
