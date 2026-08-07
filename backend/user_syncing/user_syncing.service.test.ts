import { OrganizationsService } from '@backend/organizations/organizations.service';
import { Team } from '@backend/team/team.entity';
import { TeamService } from '@backend/team/team.service';
import { User } from '@backend/users/user.entity';
import { UsersService } from '@backend/users/users.service';
import { WorkdayService } from '@backend/workday/workday.service';
import { Test } from '@nestjs/testing';
import { TeamSource } from '@shared/teams';
import {
  ITeam,
  IUser,
  OrganizationToken,
  TeamToken,
  UserRole,
  UserSource,
  UserToken,
} from '@shared/types';
import { WorkdayReportRow } from '@shared/workday';
import { Member } from '@slack/web-api/dist/response/UsersListResponse';
import { MockFunctionMetadata, ModuleMocker } from 'jest-mock';
import randomstring from 'randomstring';

import { SlackFetcher } from './slack_fetcher';
import { UserSyncingService } from './user_syncing.service';

const moduleMocker = new ModuleMocker(global);
const ORG_TOKEN = 'o_123';
const ALICE_EMAIL = 'alice@example.com';
const BOB_EMAIL = 'bob@example.com';
const CAROL_EMAIL = 'carol@example.com';

describe('UserSyncingService', () => {
  describe('synchronizeUsers', () => {
    test("Existing user's role does not change unless they are INVITED", async () => {
      const slackFetchResult = [
        createSlackMember({
          is_invited_user: false,
          profile: { email: ALICE_EMAIL },
        }),
      ];
      const { service, savedUsers } = await injectService({
        workdayReportRows: [],
        slackFetchResult,
        existingUsers: [
          createExistingUser({
            email: ALICE_EMAIL,
            organizationToken: ORG_TOKEN,
            slackId: slackFetchResult[0].id,
            role: UserRole.ENROLLED,
          }),
        ],
      });
      await service.synchronizeUsers(ORG_TOKEN);
      const saved = savedUsers();
      expect(saved.length).toBe(1);
      expect(saved[0].role).toBe(UserRole.ENROLLED);
    });
    test('Should create invited users in the INVITED state', async () => {
      const slackFetchResult = [
        createSlackMember({
          is_invited_user: true,
          profile: { email: ALICE_EMAIL },
        }),
      ];
      const { service, savedUsers } = await injectService({
        workdayReportRows: [],
        slackFetchResult,
        existingUsers: [],
      });
      await service.synchronizeUsers(ORG_TOKEN);
      const saved = savedUsers();
      expect(saved.length).toBe(1);
      expect(saved[0].role).toBe(UserRole.INVITED);
    });
    test('Should change UserRole.INVITED users to UserRole.EMPLOYEE users when the slack member is not in the invited state', async () => {
      const slackFetchResult = [
        createSlackMember({
          is_invited_user: false,
          profile: { email: ALICE_EMAIL },
        }),
      ];
      const { service, savedUsers } = await injectService({
        workdayReportRows: [],
        slackFetchResult,
        existingUsers: [
          createExistingUser({
            email: ALICE_EMAIL,
            organizationToken: ORG_TOKEN,
            slackId: slackFetchResult[0].id,
            role: UserRole.INVITED,
          }),
        ],
      });
      await service.synchronizeUsers(ORG_TOKEN);
      const saved = savedUsers();
      expect(saved.length).toBe(1);
      expect(saved[0].role).toBe(UserRole.EMPLOYEE);
    });
    test('Should update existing users by their slack id', async () => {
      const slackFetchResult = [
        createSlackMember({ profile: { email: `OTHER-${ALICE_EMAIL}` } }),
      ];
      const { service, savedUsers } = await injectService({
        workdayReportRows: [],
        slackFetchResult,
        existingUsers: [
          createExistingUser({
            email: ALICE_EMAIL,
            organizationToken: ORG_TOKEN,
            slackId: slackFetchResult[0].id,
          }),
        ],
      });
      await service.synchronizeUsers(ORG_TOKEN);
      const saved = savedUsers();
      expect(saved.length).toBe(1);
      expect(saved[0].email).toBe(ALICE_EMAIL);
    });
    test('Should associate manually created users with their slack user with a matching email', async () => {
      const slackFetchResult = [
        createSlackMember({ profile: { email: ALICE_EMAIL } }),
      ];
      const existingUsers = [
        createExistingUser({
          email: ALICE_EMAIL,
          organizationToken: ORG_TOKEN,
          slackId: null,
          source: UserSource.MANUAL,
        }),
      ];
      const { service, savedUsers } = await injectService({
        workdayReportRows: [],
        slackFetchResult,
        existingUsers,
      });
      await service.synchronizeUsers(ORG_TOKEN);
      const saved = savedUsers();
      expect(saved.length).toBe(1);
      expect(saved[0].email).toBe(ALICE_EMAIL);
      expect(saved[0].slackId).toBe(slackFetchResult[0].id);
      expect(saved[0].source).toBe(UserSource.SLACK);
    });
  });
  describe('synchronizedUsersWithWorkday', () => {
    describe('missing data', () => {
      it('should not create user when slack data is missing for the user', async () => {
        const slackFetchResult = [];
        const workdayReportRows: WorkdayReportRow[] = [
          createReportRow({ email: ALICE_EMAIL }),
        ];
        const { service, savedUsers } = await injectService({
          workdayReportRows,
          slackFetchResult,
        });

        await service.synchronizedUsersWithWorkday(ORG_TOKEN, 'wfp_123');

        const saved = savedUsers();
        expect(saved).toHaveLength(0);
      });
      it('should not create a team when the manager is missing data in slack', async () => {
        // Bob reports to Alice.
        const workdayReportRows: WorkdayReportRow[] = [
          createReportRow({ user_id: ALICE_EMAIL, email: ALICE_EMAIL }),
          createReportRow({ email: BOB_EMAIL, super_ref: ALICE_EMAIL }),
        ];
        const slackFetchResult: Member[] = [
          createSlackMember({ profile: { email: BOB_EMAIL } }),
        ];
        const { service, savedUsers, updateTeamCalls, createTeamCalls } =
          await injectService({
            workdayReportRows,
            slackFetchResult,
          });

        await service.synchronizedUsersWithWorkday(ORG_TOKEN, 'wfp_123');
        expect(savedUsers()).toHaveLength(1);
        expect(updateTeamCalls()).toHaveLength(0);
        expect(createTeamCalls()).toHaveLength(0);
      });
      it('should not create user when workday data is missing for the user', async () => {
        const workdayReportRows: WorkdayReportRow[] = [];
        const slackFetchResult: Member[] = [
          createSlackMember({ profile: { email: ALICE_EMAIL } }),
        ];
        const { service, savedUsers } = await injectService({
          workdayReportRows,
          slackFetchResult,
        });

        await service.synchronizedUsersWithWorkday(ORG_TOKEN, 'wfp_123');

        const saved = savedUsers();
        expect(saved).toHaveLength(0);
      });
      it("should deactivate existing users that don't exist in slack and the teams they manage", async () => {
        const workdayReportRows: WorkdayReportRow[] = [
          createReportRow({ email: ALICE_EMAIL }),
          createReportRow({ email: BOB_EMAIL }),
        ];
        const slackFetchResult: Member[] = [
          createSlackMember({ profile: { email: BOB_EMAIL } }),
        ];
        const existingUsers = [
          createExistingUser({
            email: ALICE_EMAIL,
            organizationToken: ORG_TOKEN,
          }),
          createExistingUser({
            email: BOB_EMAIL,
            organizationToken: ORG_TOKEN,
          }),
        ];
        const existingTeams = [
          createExistingTeam({
            manager: existingUsers[0],
            members: [existingUsers[1]],
            organizationToken: ORG_TOKEN,
          }),
        ];

        const { service, savedUsers, deleteTeamCalls } = await injectService({
          workdayReportRows,
          slackFetchResult,
          existingUsers,
          existingTeams,
        });

        await service.synchronizedUsersWithWorkday(ORG_TOKEN, 'wfp_123');

        const saved = savedUsers();
        expect(saved).toHaveLength(2);

        const bobSave = saved.find((u) => u.email === BOB_EMAIL);
        expect(bobSave).toBeTruthy();
        expect(bobSave.role).not.toBe(UserRole.INACTIVE);

        const aliceSave = saved.find((u) => u.email === ALICE_EMAIL);
        expect(aliceSave.role).toBe(UserRole.INACTIVE);

        const deletedTeams = deleteTeamCalls();
        expect(deletedTeams).toHaveLength(1);
        expect(deletedTeams[0].token).toBe(existingTeams[0].token);
        expect(deletedTeams[0].organizationToken).toBe(
          existingTeams[0].organizationToken,
        );
      });
      it("should deactivate existing users that don't exist in workday", async () => {
        const workdayReportRows: WorkdayReportRow[] = [];
        const slackFetchResult: Member[] = [
          createSlackMember({ profile: { email: ALICE_EMAIL } }),
        ];
        const existingUsers = [
          createExistingUser({
            email: ALICE_EMAIL,
            organizationToken: ORG_TOKEN,
          }),
        ];

        const { service, savedUsers } = await injectService({
          workdayReportRows,
          slackFetchResult,
          existingUsers,
        });

        await service.synchronizedUsersWithWorkday(ORG_TOKEN, 'wfp_123');

        const saved = savedUsers();
        expect(saved).toHaveLength(1);
        expect(saved[0].role).toBe(UserRole.INACTIVE);
      });
    });
    describe('upsert users', () => {
      it('should create user when both slack and workday data is present', async () => {
        const workdayReportRows: WorkdayReportRow[] = [
          createReportRow({ email: ALICE_EMAIL }),
        ];
        const slackFetchResult: Member[] = [
          createSlackMember({ profile: { email: ALICE_EMAIL } }),
        ];
        const { service, savedUsers } = await injectService({
          workdayReportRows,
          slackFetchResult,
          existingUsers: [],
        });

        await service.synchronizedUsersWithWorkday(ORG_TOKEN, 'wfp_123');

        const saved = savedUsers();
        expect(saved).toHaveLength(1);
        expect(saved[0].email).toEqual(ALICE_EMAIL);
      });
      it('Make existing user inactive when not active in workday', async () => {
        const workdayReportRows: WorkdayReportRow[] = [
          createReportRow({ email: ALICE_EMAIL, active: false }),
        ];
        const slackFetchResult: Member[] = [
          createSlackMember({ profile: { email: ALICE_EMAIL } }),
        ];
        const { service, savedUsers } = await injectService({
          workdayReportRows,
          slackFetchResult,
          existingUsers: [
            createExistingUser({
              email: ALICE_EMAIL,
              organizationToken: ORG_TOKEN,
            }),
          ],
        });

        await service.synchronizedUsersWithWorkday(ORG_TOKEN, 'wfp_123');

        const saved = savedUsers();
        expect(saved).toHaveLength(1);
        expect(saved[0].email).toEqual(ALICE_EMAIL);
        expect(saved[0].role).toEqual(UserRole.INACTIVE);
      });
      it('should use the workday name if both slack and workday names are present', async () => {
        const workdayReportRows: WorkdayReportRow[] = [
          createReportRow({
            email: ALICE_EMAIL,
            first_name: 'Alice',
            last_name: 'Apple',
          }),
          createReportRow({
            email: BOB_EMAIL,
            first_name: 'Bob',
            last_name: 'Berry',
          }),
        ];
        const slackFetchResult: Member[] = [
          createSlackMember({
            profile: { email: ALICE_EMAIL, real_name: 'WRONGNAME_Alice' },
          }),
          createSlackMember({
            profile: { email: BOB_EMAIL, real_name: 'WRONGNAME_Bob' },
          }),
        ];
        const existingUsers = [
          createExistingUser({
            email: ALICE_EMAIL,
            name: 'WRONGNAME_U_Alice',
            organizationToken: ORG_TOKEN,
          }),
        ];
        const { service, savedUsers } = await injectService({
          workdayReportRows,
          slackFetchResult,
          existingUsers,
        });

        await service.synchronizedUsersWithWorkday(ORG_TOKEN, 'wfp_123');

        const saved = savedUsers();
        expect(saved).toHaveLength(2);

        const alice = saved.find((u) => u.email === ALICE_EMAIL);
        expect(alice).toBeTruthy();
        expect(alice.name).toBe('Alice Apple');
        expect(alice.source).toBe(UserSource.SLACK);

        const bob = saved.find((u) => u.email === BOB_EMAIL);
        expect(bob).toBeTruthy();
        expect(bob.name).toBe('Bob Berry');
        expect(bob.source).toBe(UserSource.SLACK);
      });
    });
    describe('upsert teams', () => {
      it('creates new teams', async () => {
        // Bob reports to Alice.
        const workdayReportRows: WorkdayReportRow[] = [
          createReportRow({ user_id: ALICE_EMAIL, email: ALICE_EMAIL }),
          createReportRow({ email: BOB_EMAIL, super_ref: ALICE_EMAIL }),
        ];
        const slackFetchResult: Member[] = [
          createSlackMember({ profile: { email: BOB_EMAIL } }),
          createSlackMember({ profile: { email: ALICE_EMAIL } }),
        ];
        const { service, savedUsers, updateTeamCalls, createTeamCalls } =
          await injectService({
            workdayReportRows,
            slackFetchResult,
            existingTeams: [],
          });

        await service.synchronizedUsersWithWorkday(ORG_TOKEN, 'wfp_123');

        const users = savedUsers();
        expect(users).toHaveLength(2);

        const alice = users.find((u) => u.email === ALICE_EMAIL);
        expect(alice).toBeTruthy();

        const bob = users.find((u) => u.email === BOB_EMAIL);
        expect(bob).toBeTruthy();

        expect(updateTeamCalls()).toHaveLength(0);
        const createdTeams = createTeamCalls();
        expect(createdTeams).toHaveLength(1);
        expect(createdTeams[0].managerToken).toBe(alice.token);
        expect(createdTeams[0].memberTokens).toHaveLength(1);
        expect(createdTeams[0].memberTokens[0]).toBe(bob.token);
      });
      it('updates existing teams', async () => {
        const aliceToken = 'u_alice';
        const bobToken = 'u_bob';

        // Bob reports to Alice.
        const workdayReportRows: WorkdayReportRow[] = [
          createReportRow({ user_id: ALICE_EMAIL, email: ALICE_EMAIL }),
          createReportRow({ email: BOB_EMAIL, super_ref: ALICE_EMAIL }),
        ];
        const slackFetchResult: Member[] = [
          createSlackMember({ profile: { email: BOB_EMAIL } }),
          createSlackMember({ profile: { email: ALICE_EMAIL } }),
        ];
        const existingUsers: IUser[] = [
          createExistingUser({
            token: aliceToken,
            email: ALICE_EMAIL,
            organizationToken: ORG_TOKEN,
          }),
          createExistingUser({
            token: bobToken,
            email: BOB_EMAIL,
            organizationToken: ORG_TOKEN,
          }),
        ];
        const existingTeams: ITeam[] = [
          createExistingTeam({
            manager: existingUsers[0],
            members: [existingUsers[1]],
            organizationToken: ORG_TOKEN,
          }),
        ];
        const { service, updateTeamCalls, createTeamCalls } =
          await injectService({
            workdayReportRows,
            slackFetchResult,
            existingUsers,
            existingTeams,
          });

        await service.synchronizedUsersWithWorkday(ORG_TOKEN, 'wfp_123');

        expect(createTeamCalls()).toHaveLength(0);
        const updatedTeams = updateTeamCalls();
        expect(updatedTeams).toHaveLength(1);
        expect(updatedTeams[0].managerToken).toBe(aliceToken);
        expect(updatedTeams[0].memberTokens).toHaveLength(1);
        expect(updatedTeams[0].memberTokens[0]).toBe(bobToken);
      });
      it('removes team that no longer exist in workday', async () => {
        const aliceToken = 'u_alice';
        const bobToken = 'u_bob';

        const workdayReportRows: WorkdayReportRow[] = [
          createReportRow({ user_id: ALICE_EMAIL, email: ALICE_EMAIL }),
          createReportRow({ email: BOB_EMAIL }),
        ];
        const slackFetchResult: Member[] = [
          createSlackMember({ profile: { email: BOB_EMAIL } }),
          createSlackMember({ profile: { email: ALICE_EMAIL } }),
        ];
        const existingUsers: IUser[] = [
          createExistingUser({
            token: aliceToken,
            email: ALICE_EMAIL,
            organizationToken: ORG_TOKEN,
          }),
          createExistingUser({
            token: bobToken,
            email: BOB_EMAIL,
            organizationToken: ORG_TOKEN,
          }),
        ];
        const existingTeams: ITeam[] = [
          createExistingTeam({
            manager: existingUsers[0],
            members: [existingUsers[1]],
            organizationToken: ORG_TOKEN,
            source: TeamSource.WORKDAY,
          }),
        ];
        const { service, updateTeamCalls, createTeamCalls, deleteTeamCalls } =
          await injectService({
            workdayReportRows,
            slackFetchResult,
            existingUsers,
            existingTeams,
          });

        await service.synchronizedUsersWithWorkday(ORG_TOKEN, 'wfp_123');

        expect(createTeamCalls()).toHaveLength(0);
        expect(updateTeamCalls()).toHaveLength(0);
        const deletedTeams = deleteTeamCalls();
        expect(deletedTeams).toHaveLength(1);
        expect(deletedTeams[0].token).toBe(existingTeams[0].token);
        expect(deletedTeams[0].organizationToken).toBe(ORG_TOKEN);
      });
      it('removes team with inactive manager in workday', async () => {
        const aliceToken = 'u_alice';
        const bobToken = 'u_bob';

        // Bob reports to Alice.
        const workdayReportRows: WorkdayReportRow[] = [
          createReportRow({
            user_id: ALICE_EMAIL,
            email: ALICE_EMAIL,
            active: false,
          }),
          createReportRow({ email: BOB_EMAIL, super_ref: ALICE_EMAIL }),
        ];
        const slackFetchResult: Member[] = [
          createSlackMember({ profile: { email: BOB_EMAIL } }),
          createSlackMember({ profile: { email: ALICE_EMAIL } }),
        ];
        const existingUsers: IUser[] = [
          createExistingUser({
            token: aliceToken,
            email: ALICE_EMAIL,
            organizationToken: ORG_TOKEN,
          }),
          createExistingUser({
            token: bobToken,
            email: BOB_EMAIL,
            organizationToken: ORG_TOKEN,
          }),
        ];
        const existingTeams: ITeam[] = [
          createExistingTeam({
            manager: existingUsers[0],
            members: [existingUsers[1]],
            organizationToken: ORG_TOKEN,
            source: TeamSource.WORKDAY,
          }),
        ];
        const { service, updateTeamCalls, createTeamCalls, deleteTeamCalls } =
          await injectService({
            workdayReportRows,
            slackFetchResult,
            existingUsers,
            existingTeams,
          });

        await service.synchronizedUsersWithWorkday(ORG_TOKEN, 'wfp_123');

        expect(createTeamCalls()).toHaveLength(0);
        expect(updateTeamCalls()).toHaveLength(0);
        const deletedTeams = deleteTeamCalls();
        expect(deletedTeams).toHaveLength(1);
        expect(deletedTeams[0].token).toBe(existingTeams[0].token);
        expect(deletedTeams[0].organizationToken).toBe(ORG_TOKEN);
      });
    });
    it('removes reports that become inactive from their team', async () => {
      const aliceToken = 'u_alice';
      const bobToken = 'u_bob';

      // Bob reports to Alice.
      const workdayReportRows: WorkdayReportRow[] = [
        createReportRow({
          user_id: ALICE_EMAIL,
          email: ALICE_EMAIL,
        }),
        createReportRow({
          email: BOB_EMAIL,
          super_ref: ALICE_EMAIL,
          active: false,
        }),
      ];
      const slackFetchResult: Member[] = [
        createSlackMember({ profile: { email: BOB_EMAIL } }),
        createSlackMember({ profile: { email: ALICE_EMAIL } }),
      ];
      const existingUsers: IUser[] = [
        createExistingUser({
          token: aliceToken,
          email: ALICE_EMAIL,
          organizationToken: ORG_TOKEN,
        }),
        createExistingUser({
          token: bobToken,
          email: BOB_EMAIL,
          organizationToken: ORG_TOKEN,
        }),
      ];
      const existingTeams: ITeam[] = [
        createExistingTeam({
          manager: existingUsers[0],
          members: [existingUsers[1]],
          organizationToken: ORG_TOKEN,
          source: TeamSource.WORKDAY,
        }),
      ];
      const { service, updateTeamCalls, createTeamCalls, deleteTeamCalls } =
        await injectService({
          workdayReportRows,
          slackFetchResult,
          existingUsers,
          existingTeams,
        });

      await service.synchronizedUsersWithWorkday(ORG_TOKEN, 'wfp_123');

      expect(createTeamCalls()).toHaveLength(0);
      expect(deleteTeamCalls()).toHaveLength(0);
      const updatedTeams = updateTeamCalls();
      expect(updatedTeams).toHaveLength(1);
      expect(updatedTeams[0].managerToken).toBe(aliceToken);
      expect(updatedTeams[0].memberTokens).toHaveLength(0);
    });
  });
  it('removes report that is no longer in workday from their team', async () => {
    const aliceToken = 'u_alice';
    const bobToken = 'u_bob';
    const carolToken = 'u_carol';

    // Bob reports to Alice, Carol who reports to Alice no longer exists in Workday.
    const workdayReportRows: WorkdayReportRow[] = [
      createReportRow({
        user_id: ALICE_EMAIL,
        email: ALICE_EMAIL,
      }),
      createReportRow({
        email: BOB_EMAIL,
        super_ref: ALICE_EMAIL,
      }),
    ];
    const slackFetchResult: Member[] = [
      createSlackMember({ profile: { email: BOB_EMAIL } }),
      createSlackMember({ profile: { email: ALICE_EMAIL } }),
    ];
    const existingUsers: IUser[] = [
      createExistingUser({
        token: aliceToken,
        email: ALICE_EMAIL,
        organizationToken: ORG_TOKEN,
      }),
      createExistingUser({
        token: bobToken,
        email: BOB_EMAIL,
        organizationToken: ORG_TOKEN,
      }),
      createExistingUser({
        token: carolToken,
        email: CAROL_EMAIL,
        organizationToken: ORG_TOKEN,
      }),
    ];
    const existingTeams: ITeam[] = [
      createExistingTeam({
        manager: existingUsers[0],
        members: [existingUsers[1], existingUsers[2]],
        organizationToken: ORG_TOKEN,
        source: TeamSource.WORKDAY,
      }),
    ];
    const { service, updateTeamCalls, createTeamCalls, deleteTeamCalls } =
      await injectService({
        workdayReportRows,
        slackFetchResult,
        existingUsers,
        existingTeams,
      });

    await service.synchronizedUsersWithWorkday(ORG_TOKEN, 'wfp_123');

    expect(createTeamCalls()).toHaveLength(0);
    expect(deleteTeamCalls()).toHaveLength(0);
    const updatedTeams = updateTeamCalls();

    expect(updatedTeams).toHaveLength(1);
    expect(updatedTeams[0].managerToken).toBe(aliceToken);
    expect(updatedTeams[0].memberTokens).toHaveLength(1);
    expect(updatedTeams[0].memberTokens[0]).toBe(bobToken);
  });
});

function createReportRow(partial: Partial<WorkdayReportRow>): WorkdayReportRow {
  const merged: WorkdayReportRow = {
    user_id: randomstring.generate(8),
    first_name: randomstring.generate(5),
    last_name: Math.random() > 0.5 ? randomstring.generate(5) : null,
    email: `${randomstring.generate(5)}@example.com`,
    active: true,
    super_ref: null,
    ...partial,
  };

  return merged;
}

function createSlackMember(partial: Partial<Member>): Member {
  return {
    id: randomstring.generate(6),
    is_bot: false,
    deleted: false,
    name: `slack-${randomstring.generate(5)}`,
    ...partial,
  };
}

function createExistingUser(
  partial: Partial<IUser> &
    Required<Pick<IUser, 'organizationToken' | 'email'>>,
): IUser {
  return {
    token: User.generateToken(),
    name: `${randomstring.generate(4)} ${randomstring.generate(6)}`,
    source: UserSource.SLACK,
    password: randomstring.generate(),
    role: UserRole.ENROLLED,
    createdDate: new Date(),
    updatedDate: new Date(),
    disableNotifications: false,
    ...partial,
  };
}

function createExistingTeam(
  partial: Required<Pick<ITeam, 'manager' | 'members' | 'organizationToken'>> &
    Partial<Pick<ITeam, 'source'>>,
): ITeam {
  return {
    token: Team.generateToken(),
    source: TeamSource.WORKDAY,
    managerToken: partial.manager.token,
    ...partial,
  };
}

async function injectService({
  workdayReportRows,
  slackFetchResult,
  existingUsers,
  existingTeams,
}: {
  workdayReportRows: WorkdayReportRow[];
  slackFetchResult: Member[];
  existingUsers?: IUser[];
  existingTeams?: ITeam[];
}): Promise<{
  service: UserSyncingService;
  savedUsers: () => IUser[];
  updateTeamCalls: () => UpdateTeamParams[];
  createTeamCalls: () => CreateTeamParams[];
  deleteTeamCalls: () => DeleteTeamParams[];
}> {
  const usersByEmail = new Map<string, IUser>(
    existingUsers?.map((user) => [user.email, user]) ?? [],
  );
  let savedUsers: IUser[] = [];
  const updateTeamCalls: UpdateTeamParams[] = [];
  const createTeamCalls: CreateTeamParams[] = [];
  const deleteTeamCalls: DeleteTeamParams[] = [];

  const moduleRef = await Test.createTestingModule({
    providers: [
      UserSyncingService,
      {
        provide: UsersService,
        useValue: {
          // `findOne` is only used by `isFirstSync` which only effects internal notification.s
          findOne: () => null,
          getByEmail: (email: string) => usersByEmail.get(email),
          getBySlackId: (_: OrganizationToken, slackId: string) =>
            existingUsers?.find((u) => u.slackId === slackId),
          saveAll: (users: User[]) => {
            savedUsers = savedUsers.concat(users);
          },
          getUnlinkedUser: (
            organizationToken: OrganizationToken,
            email: string,
          ) => {
            return existingUsers.find(
              (u) =>
                u.organizationToken === organizationToken &&
                u.email === email &&
                !u.slackId,
            );
          },
        },
      },
      {
        provide: SlackFetcher,
        useValue: {
          getSlackMembers: () => slackFetchResult,
          processMembers: async (
            organizationToken: OrganizationToken,
            handler: (member: Member) => Promise<void>,
          ) => {
            for (const member of slackFetchResult) {
              await handler(member);
            }
          },
        },
      },
      {
        provide: OrganizationsService,
        useValue: {
          getByToken: () => ({}),
        },
      },
      {
        provide: TeamService,
        useValue: {
          getTeamByManager: (managerToken: UserToken) =>
            existingTeams?.find((team) => team.manager.token === managerToken),
          updateTeam: (
            token: TeamToken,
            managerToken: UserToken | null,
            hrbpToken: UserToken | null,
            memberTokens: UserToken[],
            name: string | null,
            organizationToken: OrganizationToken,
          ) =>
            updateTeamCalls.push({
              token,
              managerToken,
              hrbpToken,
              memberTokens,
              name,
              organizationToken,
            }),
          createTeam: (
            organizationToken: OrganizationToken,
            managerToken: UserToken | null,
            hrbpToken: UserToken | null,
            memberTokens: UserToken[],
            name?: string,
          ) =>
            createTeamCalls.push({
              organizationToken,
              managerToken,
              hrbpToken,
              memberTokens,
              name,
            }),
          deleteTeam: (
            token: TeamToken,
            organizationToken: OrganizationToken,
          ) => deleteTeamCalls.push({ token, organizationToken }),
          getManagedTeams: (
            source: TeamSource.WORKDAY,
            organizationToken: OrganizationToken,
            excludeManagerTokens: UserToken[],
          ) =>
            existingTeams?.filter(
              (t) =>
                t.organizationToken === organizationToken &&
                t.source === source &&
                excludeManagerTokens.every(
                  (excludedToken) => excludedToken !== t.manager.token,
                ),
            ) ?? [],
        },
      },
      {
        provide: WorkdayService,
        useValue: {
          fetch: () => workdayReportRows,
        },
      },
    ],
  })
    .useMocker((token) => {
      if (typeof token === 'function') {
        const mockMetadata = moduleMocker.getMetadata(
          token,
        ) as MockFunctionMetadata<any, any>;
        const Mock = moduleMocker.generateFromMetadata(mockMetadata);
        return new Mock();
      }
    })
    .compile();

  return {
    service: await moduleRef.get<UserSyncingService>(UserSyncingService),
    savedUsers: () => savedUsers,
    updateTeamCalls: () => updateTeamCalls,
    createTeamCalls: () => createTeamCalls,
    deleteTeamCalls: () => deleteTeamCalls,
  };
}

interface UpdateTeamParams {
  token: TeamToken;
  managerToken: UserToken | null;
  hrbpToken: UserToken | null;
  memberTokens: UserToken[];
  name: string | null;
  organizationToken: OrganizationToken;
}

interface CreateTeamParams {
  organizationToken: OrganizationToken;
  managerToken: UserToken | null;
  hrbpToken: UserToken | null;
  memberTokens: UserToken[];
  name?: string;
}

interface DeleteTeamParams {
  token: TeamToken;
  organizationToken: OrganizationToken;
}
