import { ISessionUserSnapshot } from '@backend/auth/session_user';
import { DeactivationService } from '@backend/deactivation/deactivation.service';
import { User } from '@backend/users/user.entity';
import { UsersService, isNotAdmin } from '@backend/users/users.service';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { GetManagersResponse, TeamSource } from '@shared/teams';
import {
  ExistingTeamResolution,
  ITeam,
  OrganizationToken,
  TeamToken,
  UserRole,
  UserToken,
} from '@shared/types';
import { filter, sortBy } from 'lodash';
import { And, Equal, In, IsNull, Not, Repository } from 'typeorm';

import { Team } from './team.entity';
import { removeMembers, unassignMembers, updateMembers } from './teams';

@Injectable()
export class TeamService {
  private readonly logger = new Logger(TeamService.name);

  constructor(
    @InjectRepository(Team) private readonly teams: Repository<Team>,
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly usersService: UsersService,
    private readonly deactivationService: DeactivationService,
  ) {}

  onModuleInit() {
    this.deactivationService.addDeactivator(
      async (userToken, organizationToken, entityManager) => {
        this.logger.log(`Removing user ${userToken} from all teams`);
        const teamRepository = entityManager.getRepository(Team);
        const managingTeams = await teamRepository.find({
          where: {
            managerToken: Equal(userToken),
            organizationToken: Equal(organizationToken),
          },
        });
        for (const managingTeam of managingTeams) {
          managingTeam.managerToken = null;
        }

        const memberTeams = await teamRepository.find({
          where: {
            organizationToken: Equal(organizationToken),
            members: {
              token: Equal(userToken),
            },
          },
          relations: {
            members: true,
          },
          // Without this relationLoadStrategy, it only returns the specified
          // user in the list of members, a consequence of the join strategy.
          // Using the query strategy correctly returns the entire list of team
          // members.
          relationLoadStrategy: 'query',
        });
        for (const memberTeam of memberTeams) {
          memberTeam.members =
            memberTeam.members?.filter(
              (member) => member.token !== userToken,
            ) ?? [];
        }

        await teamRepository.save([...managingTeams, ...memberTeams]);
      },
    );
  }

  async getTeamPickerManagers(currentUser: ISessionUserSnapshot) {
    let subTeams: ITeam[];
    if (currentUser.role === UserRole.HR_ADMIN) {
      subTeams = await this.getTeams(currentUser.organizationToken);
    } else {
      const user = await this.usersService.getByToken(currentUser.token);
      subTeams = await this.getSubTeams(
        user.managingTeams.map((team) => team.token),
        user.organizationToken,
      );
    }

    return sortBy(filter(subTeams.map((team) => team.manager)), 'manager.name');
  }

  getTeams(organizationToken: OrganizationToken) {
    return this.teams.find({
      where: { organizationToken },
      order: {
        name: 'ASC',
        manager: { name: 'ASC' },
        members: { name: 'ASC' },
      },
      relations: { manager: true, members: true, hrbp: true },
    });
  }

  async getTeamsManagedBy(
    userToken: UserToken,
    organizationToken: OrganizationToken,
  ) {
    const teams = await this.getTeamsByManagers(organizationToken, [userToken]);
    const teamTokens = teams.map((team) => team.token);
    const allManagedTeams = await this.getSubTeams(
      teamTokens,
      organizationToken,
    );
    return allManagedTeams;
  }

  async getSubTeams(
    teamTokens: TeamToken[],
    organizationToken: OrganizationToken,
  ) {
    const teamsSeen = new Set<TeamToken>();
    const rootTeams = await this.teams.find({
      where: { token: In(teamTokens), organizationToken },
      order: { name: 'ASC', manager: { name: 'ASC' } },
      relations: { manager: true, members: true, hrbp: true },
    });
    if (rootTeams.length === 0) {
      return [];
    }

    const allSubTeams: ITeam[] = rootTeams;
    let subTeams = allSubTeams;
    while (subTeams.length > 0) {
      for (const subTeam of subTeams) {
        teamsSeen.add(subTeam.token);
      }
      const possibleManagerTokens = subTeams.flatMap((team) =>
        team.members.map((member) => member.token),
      );
      subTeams = await this.getTeamsByManagers(
        organizationToken,
        possibleManagerTokens,
      );
      subTeams = subTeams.filter((team) => !teamsSeen.has(team.token));
      allSubTeams.push(...subTeams);
    }

    return sortBy(allSubTeams, 'manager.name');
  }

  /**
   * @deprecated This method is no longer safe as managers can manager multiple teams
   * and this method makes no guarantee over which team would be returned
   */
  getTeamByManager(managerToken: UserToken) {
    return this.teams.findOne({
      where: {
        manager: { token: managerToken },
      },
      relations: { manager: true, hrbp: true, members: true },
    });
  }

  getTeamsByManagers(
    organizationToken: OrganizationToken,
    managerTokens: UserToken[],
  ): Promise<ITeam[]> {
    return this.teams.find({
      where: {
        manager: { token: In(managerTokens) },
        organizationToken,
      },
      relations: { manager: true, hrbp: true, members: true },
    });
  }

  async getManagers(
    currentUser: ISessionUserSnapshot,
  ): Promise<GetManagersResponse> {
    const results = await this.teams
      .createQueryBuilder('team')
      .where({ organizationToken: currentUser.organizationToken })
      .distinctOn(['team.managerToken'])
      .leftJoinAndSelect('team.manager', 'manager')
      .getMany();

    const managers = filter(results.map((t) => t.manager));
    return { managers };
  }

  async createTeam(
    organizationToken: OrganizationToken,
    managerToken: UserToken | null,
    hrbpToken: UserToken | null,
    memberTokens: UserToken[],
    existingTeamResolutions: Record<UserToken, ExistingTeamResolution>,
    source: TeamSource,
    name?: string,
  ) {
    // find manager and update role
    const manager = managerToken
      ? await this.usersService.getOrganizationUser(
          managerToken,
          organizationToken,
        )
      : null;
    if (manager && isNotAdmin(manager)) {
      manager.role = UserRole.ENROLLED;
    }

    const hrbp = hrbpToken
      ? await this.usersService.getOrganizationUser(
          hrbpToken,
          organizationToken,
        )
      : null;
    if (hrbp && isNotAdmin(manager)) {
      hrbp.role = UserRole.HRBP;
    }

    // create the new team entity
    const team = this.teams.create({
      token: Team.generateToken(),
      organizationToken,
      manager,
      hrbp,
      name,
      source,
    });

    // add members
    const members = await this.users.find({
      where: { token: In(memberTokens), organizationToken },
      relations: {
        teams: true,
      },
    });
    updateMembers(team, members, existingTeamResolutions);

    // save changes
    await this.users.manager.transaction(async (entityManager) => {
      await entityManager.save(
        [team, manager, hrbp, ...members].filter((entity) => !!entity),
      );
    });

    return await this.getByToken(team.token, organizationToken);
  }

  async updateTeam(
    teamToken: TeamToken,
    managerToken: UserToken | null,
    hrbpToken: UserToken | null,
    memberTokens: UserToken[],
    existingTeamResolutions: Record<UserToken, ExistingTeamResolution>,
    name: string | null,
    organizationToken: OrganizationToken,
    source?: TeamSource,
  ) {
    const team = await this.getByToken(teamToken, organizationToken);
    if (!team) {
      throw new NotFoundException();
    }

    team.name = name;
    team.source = source;

    // find manager, update team and update manager role
    const newManager = managerToken
      ? await this.usersService.getOrganizationUser(
          managerToken,
          organizationToken,
        )
      : null;
    if (newManager) {
      team.manager = newManager;
      team.managerToken = newManager?.token;
      if (isNotAdmin(team.manager)) {
        newManager.role = UserRole.ENROLLED;
      }
    } else {
      team.manager = null;
      team.managerToken = null;
    }

    // find hrbp, update team and update hrbp role
    const hrbp = hrbpToken
      ? await this.usersService.getOrganizationUser(
          hrbpToken,
          organizationToken,
        )
      : null;
    team.hrbp = hrbp;
    if (hrbp && isNotAdmin(hrbp)) {
      hrbp.role = UserRole.HRBP;
    }

    // Assign manager, team and role of all members
    const newMembers = await this.usersService.findOrganizationUsers(
      memberTokens,
      organizationToken,
    );
    updateMembers(team, newMembers, existingTeamResolutions);

    // Unassign team and manager of removed members
    const removedMembers = team.members.filter(
      (existingMember) => !memberTokens.includes(existingMember.token),
    );
    removeMembers(team, removedMembers);

    // save changes
    await this.users.manager.transaction(async (entityManager) => {
      await entityManager.save(
        [team, newManager, ...removedMembers, ...newMembers].filter(
          (user) => !!user,
        ),
      );
    });

    return await this.getByToken(team.token, organizationToken);
  }

  async getByTokens(
    teamTokens: TeamToken[],
    organizationToken: OrganizationToken,
  ): Promise<ITeam[]> {
    return await this.teams.find({
      where: {
        token: In(teamTokens),
        organizationToken,
      },
      relations: {
        manager: true,
        hrbp: true,
        members: { teams: true },
      },
    });
  }

  async getByToken(teamToken: TeamToken, organizationToken: OrganizationToken) {
    return await this.teams.findOne({
      where: {
        token: And(Equal(teamToken), Not(IsNull())),
        organizationToken,
      },
      relations: {
        manager: true,
        hrbp: true,
        members: { teams: true },
      },
    });
  }

  async deleteTeam(teamToken: TeamToken, organizationToken: OrganizationToken) {
    const team = await this.getByToken(teamToken, organizationToken);
    if (!team) {
      throw new NotFoundException();
    }

    unassignMembers(team);
    // soft delete team and save member changes
    await this.users.manager.transaction(async (entityManager) => {
      const teamsRepository = entityManager.getRepository(Team);
      await entityManager.save(team.members);
      await teamsRepository.softRemove(team);
    });
  }

  async getManagedTeams(
    source: TeamSource.WORKDAY,
    organizationToken: OrganizationToken,
    excludeManagerTokens: UserToken[],
  ): Promise<ITeam[]> {
    return await this.teams.find({
      where: {
        organizationToken,
        source,
        manager: { token: Not(In(excludeManagerTokens)) },
      },
    });
  }

  async assignManager(
    userToken: UserToken,
    managerTokens: UserToken[],
    organizationToken: OrganizationToken,
  ) {
    let user = await this.usersService.getByToken(userToken);
    if (!user) {
      throw new NotFoundException();
    }

    const originalManagerTokens = user.managerTokens ?? [];
    const removedManagerTokens = findRemovedElements(
      originalManagerTokens,
      managerTokens,
    );
    const newManagerTokens = findRemovedElements(
      managerTokens,
      originalManagerTokens,
    );

    for (const removedManagerToken of removedManagerTokens) {
      const oldTeams = await this.getTeamsByMemberAndManager(
        userToken,
        removedManagerToken,
        organizationToken,
      );
      oldTeams.forEach((team) => {
        team.members = team.members.filter(
          (member) => member.token !== userToken,
        );
        removeMembers(team, [user]);
      });

      // save changes
      await this.users.manager.transaction(async (entityManager) => {
        await entityManager.save([...oldTeams, user]);
      });

      for (const team of oldTeams) {
        if (team.members.length == 0) {
          await this.deleteTeam(team.token, organizationToken);
        }
      }

      // Refresh user from the DB.
      user = await this.usersService.getByToken(userToken);
    }

    for (const newManagerToken of newManagerTokens) {
      const newTeams = await this.getTeamsByManagers(organizationToken, [
        newManagerToken,
      ]);
      let newTeam = newTeams.length > 0 ? newTeams[0] : null;
      if (newTeam) {
        updateMembers(newTeam, [user], {});
        // save changes
        await this.users.manager.transaction(async (entityManager) => {
          await entityManager.save([newTeam, user]);
        });
      } else {
        newTeam = await this.createTeam(
          organizationToken,
          newManagerToken,
          null,
          [userToken],
          {},
          TeamSource.MANUAL,
        );
      }

      // Refresh user from the DB.
      user = await this.usersService.getByToken(userToken);
    }

    // Update the primary manager if necessary.
    if (
      originalManagerTokens.length > 1 &&
      managerTokens.length > 1 &&
      originalManagerTokens[0] !== managerTokens[0]
    ) {
      await this.usersService.updatePrimaryManager(
        user.token,
        managerTokens[0],
        organizationToken,
      );
    }
  }

  async getTeamsByMemberAndManager(
    userToken: UserToken,
    managerToken: UserToken,
    organizationToken: OrganizationToken,
  ): Promise<Team[]> {
    return await this.teams.find({
      where: {
        organizationToken: Equal(organizationToken),
        manager: { token: Equal(managerToken) },
        members: { token: Equal(userToken) },
      },
      relations: { manager: true, hrbp: true, members: true },
      relationLoadStrategy: 'query',
    });
  }
}

// Array helper
export function findRemovedElements<T>(firstArray: T[], secondArray: T[]): T[] {
  return firstArray.filter((element) => !secondArray.includes(element));
}
