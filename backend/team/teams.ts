import { isNotAdmin } from '@backend/users/users.service';
import {
  ExistingTeamResolution,
  ITeam,
  IUser,
  UserRole,
  UserToken,
} from '@shared/types';
import { AssertionError } from 'assert';
import { sortBy, uniqBy } from 'lodash';

export const unassignMembers = (team: ITeam) => {
  // Unassign team and manager of removed members
  for (const member of team.members) {
    member.teams = member.teams.filter(
      (membersTeam) => membersTeam.token !== team.token,
    );
    member.managerTokens = computeManagerTokens(
      member.teams,
      member.managerTokens,
      team,
    );
    member.managerToken =
      member.managerTokens.length > 0 ? member.managerTokens[0] : null;
  }
};

export const updateMembers = (
  team: ITeam,
  newMembers: IUser[],
  existingTeamResolutions: Record<UserToken, ExistingTeamResolution> = {},
) => {
  for (const newMember of newMembers) {
    if (!newMember.teams) {
      throw new AssertionError({
        message: `New members must have teams relation loaded to be added to a team`,
      });
    }

    if (isNotAdmin(newMember) && newMember.role !== UserRole.HRBP) {
      newMember.role = UserRole.ENROLLED;
    }
    if (
      existingTeamResolutions[newMember.token] ===
      ExistingTeamResolution.MOVE_TEAMS
    ) {
      newMember.teams = [];
      newMember.managerTokens = [];
      newMember.managerToken = null;
    }
    const alreadyOnTeam = newMember.teams.some((t) => t.token === team.token);
    if (!alreadyOnTeam) {
      newMember.teams.push(team);
    }

    newMember.managerTokens = computeManagerTokens(
      newMember.teams,
      newMember.managerTokens,
      team,
    );
    if (newMember.managerTokens.length > 0) {
      newMember.managerToken = newMember.managerTokens[0];
    }
  }
};

export const removeMembers = (team: ITeam, removedMembers: IUser[]) => {
  for (const removedMember of removedMembers) {
    removedMember.teams = removedMember.teams.filter(
      (memberTeam) => memberTeam.token !== team.token,
    );
    removedMember.managerTokens = computeManagerTokens(
      removedMember.teams,
      removedMember.managerTokens,
      team,
    );
    removedMember.managerToken =
      removedMember.managerTokens.length > 0
        ? removedMember.managerTokens[0]
        : null;
  }
};

const computeManagerTokens = (
  currentTeams: ITeam[],
  oldManagerTokens: UserToken[] = [],
  updatedTeam?: ITeam,
) => {
  // retain order of managerTokens when teams are added/remove
  // and when managers are removed/added/replaced
  // where a manager replacing an old manager should get the old
  // managers sort order and thus become the new primary manager
  const currentManagers = uniqBy(currentTeams, 'managerToken')
    .map((t) => {
      const teamManagerToken =
        t.token === updatedTeam?.token
          ? updatedTeam.manager?.token
          : t.managerToken;
      const previousManagerToken = t.managerToken;
      return {
        managerToken: teamManagerToken,
        sort: previousManagerToken
          ? (oldManagerTokens ?? []).indexOf(previousManagerToken)
          : Number.MAX_SAFE_INTEGER,
      };
    })
    .filter(({ managerToken }) => !!managerToken);

  return sortBy(currentManagers, ({ sort }) =>
    sort === -1 ? Number.MAX_SAFE_INTEGER : sort,
  ).map(({ managerToken }) => managerToken);
};
