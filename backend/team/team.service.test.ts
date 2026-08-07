import { generateToken } from '@backend/common/generateToken';
import { ExistingTeamResolution, ITeam, IUser, UserRole } from '@shared/types';

import { removeMembers, unassignMembers, updateMembers } from './teams';

describe('TeamService', () => {
  describe('unassignMembers', () => {
    test('simple case', () => {
      const user1 = mockUser();
      const team1 = mockTeam(mockUser(), [user1]);

      unassignMembers(team1 as any);

      expect(user1.teams).toHaveLength(0);
      expect(user1.managerTokens).toHaveLength(0);
      expect(user1.managerToken).toBeNull();
    });

    test('user w/ multiple teams', () => {
      const user1 = mockUser();
      const user2 = mockUser();
      const team1 = mockTeam(mockUser(), [user1, user2]);
      const team2 = mockTeam(mockUser(), [user2]);

      unassignMembers(team1 as any);

      expect(user1.teams).toHaveLength(0);
      expect(user1.managerTokens).toHaveLength(0);
      expect(user1.managerToken).toBeNull();
      expect(user2.teams.map((t) => t.token)).toEqual([team2.token]);
      expect(user2.managerTokens).toEqual([team2.managerToken]);
      expect(user2.managerToken).toBe(team2.managerToken);
    });
  });

  describe('updateMembers', () => {
    test('add single member', () => {
      const manager1 = mockUser();
      const user1 = mockUser();
      const team1 = mockTeam(manager1);

      updateMembers(team1, [user1], {});

      expect(user1.teams.map((t) => t.token)).toEqual([team1.token]);
      expect(user1.managerTokens).toEqual([manager1.token]);
      expect(user1.managerToken).toBe(manager1.token);
      expect(user1.role).toBe(UserRole.ENROLLED);
    });
    test('add admin member', () => {
      const manager1 = mockUser();
      const user1 = mockUser(UserRole.HR_ADMIN);
      const team1 = mockTeam(manager1);

      updateMembers(team1, [user1], {});

      expect(user1.teams.map((t) => t.token)).toEqual([team1.token]);
      expect(user1.managerTokens).toEqual([manager1.token]);
      expect(user1.managerToken).toBe(manager1.token);
      expect(user1.role).toBe(UserRole.HR_ADMIN);
    });
    test('add multiple members', () => {
      const manager1 = mockUser();
      const user1 = mockUser();
      const user2 = mockUser();
      const team1 = mockTeam(manager1);

      updateMembers(team1, [user1, user2], {});

      expect(user1.teams.map((t) => t.token)).toEqual([team1.token]);
      expect(user1.managerTokens).toEqual([manager1.token]);
      expect(user1.managerToken).toBe(manager1.token);
      expect(user2.teams.map((t) => t.token)).toEqual([team1.token]);
      expect(user2.managerTokens).toEqual([manager1.token]);
      expect(user2.managerToken).toBe(manager1.token);
    });
    test('existing teams', () => {
      const user1 = mockUser();
      const team1 = mockTeam(mockUser());
      const user2 = mockUser();
      const team2 = mockTeam(mockUser());

      updateMembers(team1, [user1], {});
      updateMembers(team2, [user2], {});
      updateMembers(team1, [user2], {});

      expect(tokensOf(user1.teams)).toEqual([team1.token]);
      expect(user1.managerTokens).toEqual([team1.managerToken]);
      expect(user1.managerToken).toBe(team1.managerToken);
      expect(tokensOf(user2.teams)).toEqual([team2.token, team1.token]);
      expect(user2.managerTokens).toEqual([
        team2.managerToken,
        team1.managerToken,
      ]);
      expect(user2.managerToken).toBe(team2.managerToken);
    });
    test('existing teams move', () => {
      const user1 = mockUser();
      mockTeam(mockUser(), [user1]);
      const team2 = mockTeam(mockUser());

      updateMembers(team2, [user1], {
        [user1.token]: ExistingTeamResolution.MOVE_TEAMS,
      });

      expect(tokensOf(user1.teams)).toEqual([team2.token]);
      expect(user1.managerTokens).toEqual([team2.managerToken]);
      expect(user1.managerToken).toBe(team2.managerToken);
    });

    test('update single member', () => {
      const manager1 = mockUser();
      const manager2 = mockUser();
      const user1 = mockUser();
      const team1 = mockTeam(manager1, [user1]);
      team1.manager = manager2;
      team1.managerToken = manager2.token;

      updateMembers(team1, [user1]);

      expect(tokensOf(user1.teams)).toEqual([team1.token]);
      expect(user1.managerTokens).toEqual([team1.managerToken]);
      expect(user1.managerToken).toBe(team1.managerToken);
    });

    test('prevent duplicate managerTokens', () => {
      const manager = mockUser();
      const user1 = mockUser();
      const team1 = mockTeam(manager);
      const team2 = mockTeam(mockUser());
      const team3 = mockTeam(manager);

      updateMembers(team1, [user1], {});
      updateMembers(team2, [user1], {});
      updateMembers(team3, [user1], {});

      expect(tokensOf(user1.teams)).toEqual([
        team1.token,
        team2.token,
        team3.token,
      ]);
      expect(user1.managerTokens).toEqual([
        team1.managerToken,
        team2.managerToken,
      ]);
      expect(user1.managerToken).toBe(team1.managerToken);
    });
    test('ensure teams relation has been loaded', () => {
      const manager1 = mockUser();
      const user1 = mockUser();
      const team1 = mockTeam(manager1);
      user1.teams = undefined;

      expect(() => updateMembers(team1, [user1], {})).toThrowError();
    });
  });

  describe('removeMembers', () => {
    test('remove single member', () => {
      const manager1 = mockUser();
      const user1 = mockUser();
      const team1 = mockTeam(manager1, [user1]);

      removeMembers(team1, [user1]);

      expect(user1.teams).toHaveLength(0);
      expect(user1.managerTokens).toHaveLength(0);
      expect(user1.managerToken).toBeNull();
    });

    test('remove single member 2', () => {
      const manager1 = mockUser();
      const user1 = mockUser();
      const user2 = mockUser();
      const team1 = mockTeam(manager1, [user1, user2]);

      removeMembers(team1, [user1]);

      expect(user1.teams).toHaveLength(0);
      expect(user1.managerTokens).toHaveLength(0);
      expect(user1.managerToken).toBeNull();
      expect(tokensOf(user2.teams)).toEqual([team1.token]);
      expect(user2.managerTokens).toEqual([team1.managerToken]);
      expect(user2.managerToken).toBe(team1.managerToken);
    });

    test('remove multiple members', () => {
      const manager1 = mockUser();
      const user1 = mockUser();
      const user2 = mockUser();
      const team1 = mockTeam(manager1, [user1, user2]);

      removeMembers(team1, [user1, user2]);

      expect(user1.teams).toHaveLength(0);
      expect(user1.managerTokens).toHaveLength(0);
      expect(user1.managerToken).toBeNull();
    });

    test('remove user w/ multiple teams', () => {
      const manager1 = mockUser();
      const user1 = mockUser();
      const team1 = mockTeam(manager1, [user1]);
      const team2 = mockTeam(manager1, [user1]);

      removeMembers(team1, [user1]);

      expect(tokensOf(user1.teams)).toEqual([team2.token]);
      expect(user1.managerTokens).toEqual([team2.managerToken]);
      expect(user1.managerToken).toBe(team2.managerToken);
    });

    test('ensure teams relation has been loaded', () => {
      const manager1 = mockUser();
      const user1 = mockUser();
      const team1 = mockTeam(manager1, [user1]);
      user1.teams = undefined;

      expect(() => removeMembers(team1, [user1])).toThrowError();
    });
  });
});

const tokensOf = (things: Array<{ token: string }>) => {
  return things.map((t) => t.token);
};

const mockUser = (role = UserRole.EMPLOYEE): IUser => {
  return { token: generateToken('u_')(), teams: [], role } as any;
};
const mockTeam = (manager: IUser | null, members: IUser[] = []): ITeam => {
  const team: ITeam = {
    token: generateToken('tm_')(),
    manager,
    managerToken: manager?.token,
    members,
  } as any;

  for (const member of members) {
    if (member.teams) {
      member.teams.push(team);
    } else {
      member.teams = [team];
    }
    if (manager) {
      if (member.managerTokens) {
        member.managerTokens.push(manager.token);
      } else {
        member.managerTokens = [manager.token];
        member.managerToken = manager.token;
      }
    }
  }

  return team;
};
