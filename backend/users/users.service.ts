import { ISessionUserSnapshot } from '@backend/auth/session_user';
import { hashPassword } from '@backend/common/passwords';
import { TransactionalEntityManager } from '@backend/common/typeorm';
import { DeactivationService } from '@backend/deactivation/deactivation.service';
import {
  InternalNotificationScheduler,
  InternalNotificationType,
} from '@backend/job_queues/InternalNotificationScheduler';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  createUserTokenNameMap,
  populateUserMap,
} from '@shared/createUserTokenNameMap';
import { dateString } from '@shared/dateString';
import {
  CUSTOMER_USER_ROLES,
  ENROLLABLE_CUSTOMER_USER_ROLES,
  ENROLLED_CUSTOMER_USER_ROLES,
  FOR_ENROLLMENT_USER_ROLES,
  IOrganizationMember,
  ISearchResults,
  IUser,
  OrganizationToken,
  UserMap,
  UserRole,
  UserSource,
  UserToken,
  UserTokenNameMap,
} from '@shared/types';
import {
  IUserListRow,
  hasManager,
  isManagerOf,
  primaryManagerTokenOf,
} from '@shared/users';
import { assign, uniqBy } from 'lodash';
import randomstring from 'randomstring';
import {
  And,
  ArrayContains,
  DataSource,
  Equal,
  FindManyOptions,
  FindOneOptions,
  FindOptionsRelations,
  FindOptionsWhere,
  ILike,
  In,
  IsNull,
  Not,
  Repository,
} from 'typeorm';

import { generateExportUserListXlsx } from './generateExportUserListXlsx';
import { LoginToken } from './login_token.entity';
import { User } from './user.entity';

export const DEFAULT_SUPER_USER: Partial<IUser> = {
  password: 'duper',
  email: 'super@flint.cc',
  name: 'Super',
  role: UserRole.SUPER,
};

interface ISelectUserSearch {
  query: string;
  limit: number;
  organizationToken: OrganizationToken;
  managerToken: UserToken;
  roleFilter?: UserRole;
  includeOnly?: UserToken[];
  forEnrollment?: boolean;
}

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(LoginToken)
    private readonly loginTokens: Repository<LoginToken>,
    private readonly deactivationService: DeactivationService,
    private readonly internalNotificationScheduler: InternalNotificationScheduler,
  ) {}

  onModuleInit() {
    this.deactivationService.addDeactivator(
      async (userToken, organizationToken, entityManager) => {
        this.logger.log(
          `Setting user ${userToken} role to INACTIVE and clearing manager tokens`,
        );
        const user = await entityManager.getRepository(User).findOne({
          where: {
            token: Equal(userToken),
          },
        });
        if (!user || !CUSTOMER_USER_ROLES.includes(user.role)) {
          return;
        } else if (
          organizationToken &&
          user.organizationToken !== organizationToken
        ) {
          throw new BadRequestException();
        }

        user.role = UserRole.DELETED;
        user.managerToken = null;
        user.managerTokens = [];
        await entityManager.save(user);
      },
    );
  }

  get repository() {
    return this.dataSource.getRepository(User);
  }

  async onApplicationBootstrap() {
    const userCount = await this.repository.count();
    if (userCount === 0) {
      this.logger.log('No users exist, seeding super user');
      this.insert(DEFAULT_SUPER_USER);
    }
  }

  async paginateEnrolledUsers(
    organizationToken: OrganizationToken,
    handler: (user: IUser) => Promise<void>,
  ) {
    let skip = 0;
    let currentResults = 0;
    do {
      const [results] = await this.repository.findAndCount({
        skip,
        take: 1000,
        order: {
          createdDate: 'DESC',
        },
        where: {
          organizationToken,
          role: In(ENROLLED_CUSTOMER_USER_ROLES),
        },
      });
      currentResults = results.length;
      skip += results.length;

      for (const user of results) {
        await handler(user);
      }
    } while (currentResults > 0);
  }

  async getSessionUserSnapshot(
    token: UserToken,
  ): Promise<ISessionUserSnapshot> {
    return await this.repository.findOne({
      where: { token },
    });
  }

  async assertEmailNotInUse(email: string, userToken?: UserToken) {
    const user = await this.repository
      .createQueryBuilder('user')
      .where('LOWER(user.email) = :email OR LOWER(user.googleEmail) = :email', {
        email: email.toLowerCase(),
      })
      .getOne();
    if (!user || userToken === user.token) {
      return;
    }

    throw new BadRequestException({
      statusCode: 400,
      displayMessage: 'Email is already in use',
    });
  }

  async insert(userAttributes: Partial<IUser>) {
    if (userAttributes.email) {
      await this.assertEmailNotInUse(userAttributes.email);
    }

    userAttributes.token = User.generateToken();
    if (userAttributes.password) {
      userAttributes.password = await hashPassword(userAttributes.password);
    }
    userAttributes.source = UserSource.MANUAL;
    await this.repository.insert(userAttributes);
    const user = await this.getByToken(userAttributes.token);
    this.notifyIfNewlyEnrolled(user);
    return user;
  }

  async adminCreateOrEnrollUser({
    name,
    email,
    role,
    organizationToken,
  }: {
    name: string;
    email: string;
    role: UserRole;
    organizationToken: OrganizationToken;
  }) {
    const existingUser = await this.getByEmail(email);
    if (
      existingUser &&
      ENROLLABLE_CUSTOMER_USER_ROLES.includes(existingUser.role)
    ) {
      return await this.update(existingUser.token, { name, email, role });
    }
    return await this.insert({ name, email, role, organizationToken });
  }

  async update(userToken: UserToken, userAttributes: Partial<User>) {
    const user = await this.getByToken(userToken);
    if (!user) {
      return null;
    }
    const originalRole = user.role;

    if (userAttributes.email) {
      await this.assertEmailNotInUse(userAttributes.email, userToken);
    }

    // update source if name changes
    if (!!userAttributes.name && user.name !== userAttributes.name) {
      user.source = UserSource.MANUAL;
    }
    assign(user, userAttributes);
    await this.repository.save(user);
    const updatedUser = await this.getByToken(userToken);
    this.notifyIfNewlyEnrolled(updatedUser, originalRole);
    return updatedUser;
  }

  async notifyIfNewlyEnrolled(user: User, originalRole?: UserRole) {
    if (
      ENROLLED_CUSTOMER_USER_ROLES.includes(user.role) &&
      (!originalRole || !ENROLLED_CUSTOMER_USER_ROLES.includes(originalRole))
    ) {
      await this.internalNotificationScheduler.addJob({
        eventType: InternalNotificationType.USER_ENROLLED,
        organizationToken: user.organizationToken,
        userToken: user.token,
      });
    }
  }

  async resetFirstLogin(userToken: UserToken) {
    const user = await this.getByToken(userToken);
    user.firstLoginDate = null;
    await this.repository.save(user);
  }

  async updatePassword(userToken: UserToken, password: string) {
    const user = await this.getByToken(userToken);
    if (!user) {
      throw new BadRequestException();
    }

    user.password = await hashPassword(password);
    await this.repository.save(user);
  }

  async getBySlackId(organizationToken: OrganizationToken, slackId: string) {
    if (!organizationToken || !slackId) {
      return null;
    }
    return await this.repository.findOne({
      where: { organizationToken, slackId },
    });
  }

  async getManyBySlackId(
    organizationToken: OrganizationToken,
    slackIds: string[],
  ) {
    if (!organizationToken || !slackIds || slackIds.length === 0) {
      return [];
    }
    return await this.repository.find({
      where: {
        organizationToken: Equal(organizationToken),
        slackId: In(slackIds),
      },
    });
  }

  async getUnlinkedUser(organizationToken: OrganizationToken, email: string) {
    return await this.findOne({
      where: {
        organizationToken,
        slackId: IsNull(),
        email: email.toLowerCase(),
      },
    });
  }

  async getByToken(userToken: UserToken) {
    if (!userToken) {
      return null;
    }

    return await this.repository.findOne({
      where: { token: userToken },
      relations: { teams: true, managingTeams: true },
    });
  }

  async getSessionUser(userToken: UserToken) {
    const user = await this.repository.findOne({
      where: { token: userToken },
      relations: ['teams', 'managingTeams', 'managingTeams.members'],
    });
    const managers = await this.getManagersOf(user);
    const organizationMembers = user
      ? await this.getSubOrganizationMembers(user.token, user.organizationToken)
      : [];
    const managesPeople = organizationMembers.length > 0;
    const managesManagers = organizationMembers.some(
      (member) => !isManagerOf(member, user.token),
    );

    return {
      managers,
      user,
      managesPeople,
      managesManagers,
      organizationMembers,
    };
  }

  async getOrganizationUser(
    userToken: UserToken,
    organizationToken: OrganizationToken,
    joins: { withTeam: boolean } = { withTeam: false },
  ) {
    if (!userToken || !organizationToken) {
      return null;
    }

    return await this.repository.findOne({
      where: { token: And(Equal(userToken), Not(IsNull())), organizationToken },
      relations: {
        organization: true,
        ...(joins.withTeam ? { teams: true, managingTeams: true } : {}),
      },
    });
  }

  getPrimaryManagerOf(user: IUser | ISessionUserSnapshot) {
    if (!hasManager(user)) {
      return undefined;
    }

    return this.getOrganizationUser(
      primaryManagerTokenOf(user),
      user.organizationToken,
    );
  }

  async updatePrimaryManager(
    userToken: UserToken,
    primaryManager: UserToken,
    organizationToken: OrganizationToken,
  ) {
    const user = await this.getOrganizationUser(userToken, organizationToken);
    if (!user || !isManagerOf(user, primaryManager)) {
      throw new BadRequestException();
    }

    const otherManagers = user.managerTokens.filter(
      (token) => token !== primaryManager,
    );
    user.managerTokens = [primaryManager, ...otherManagers];
    await this.repository.save(user);
  }

  async getManagersOf(user: IUser | ISessionUserSnapshot) {
    if (!hasManager(user)) {
      return [];
    }

    const managers = await this.findAllByTokens(user.managerTokens);
    // return sorted based on managerTokens to preserve primary vs secondary managers
    return user.managerTokens.map((token) =>
      managers.find((manager) => manager.token === token),
    );
  }

  async getOrganizationUsers(
    userTokens: UserToken[],
    organizationToken: OrganizationToken,
  ) {
    if (userTokens.length === 0 || !organizationToken) {
      return [];
    }

    return await this.repository.find({
      where: { token: And(In(userTokens), Not(IsNull())), organizationToken },
    });
  }

  async findUsersWhere(where: FindManyOptions<User>['where'], take?: number) {
    return await this.repository.find({
      where,
      take,
    });
  }

  async find(options: FindManyOptions<User>) {
    return await this.repository.find(options);
  }

  async selectUserSearch({
    organizationToken,
    managerToken,
    limit,
    query,
    roleFilter,
    includeOnly,
    forEnrollment,
  }: ISelectUserSearch) {
    const roles = !forEnrollment
      ? ENROLLED_CUSTOMER_USER_ROLES
      : FOR_ENROLLMENT_USER_ROLES;
    const where: FindOptionsWhere<IUser> | Array<FindOptionsWhere<IUser>> = {
      organizationToken,
      role:
        // If this is for enrollemnt, and the role filter is EMPLOYEE, add the DELETED role.
        // This is a small hack, since the role filter doesn't support multiple roles.
        roleFilter == UserRole.EMPLOYEE && forEnrollment
          ? In([roleFilter, UserRole.DELETED])
          : roleFilter && roles.includes(roleFilter)
          ? roleFilter
          : In(roles),
      managerTokens: managerToken ? ArrayContains([managerToken]) : undefined,
      token: includeOnly ? In(includeOnly) : undefined,
    };

    const relations: FindOptionsRelations<User> = {
      teams: true,
    };
    const whereSkipTakeOrder: FindManyOptions<User> = {
      skip: 0,
      take: limit,
      order: {
        name: 'ASC',
      },
    };
    const usersStartingWithQuery: IUser[] = await this.repository.find({
      ...whereSkipTakeOrder,
      where: {
        ...where,
        name: ILike(`${query}%`),
      },
      relations,
    });
    let usersContainingQuery: IUser[] = [];
    if (usersStartingWithQuery.length < limit) {
      usersContainingQuery = await this.repository.find({
        ...whereSkipTakeOrder,
        where: {
          ...where,
          name: ILike(`%${query}%`),
        },
        relations,
      });
    }
    return uniqBy(
      [...usersStartingWithQuery, ...usersContainingQuery],
      'token',
    ).slice(0, limit);
  }

  async findUsers(
    skip: number,
    limit: number,
    where?: FindOptionsWhere<IUser> | Array<FindOptionsWhere<IUser>>,
  ): Promise<ISearchResults<User>> {
    const [users, total] = await this.repository.findAndCount({
      skip,
      take: limit,
      order: {
        name: 'ASC',
      },
      where,
      relations: { teams: true, managingTeams: true },
    });
    const managerTokens = users.flatMap((user) => user.managerTokens);
    const userMap = await this.createUserMap(managerTokens);
    return { results: users, total, userMap };
  }

  async findAllOrganizationUsers(
    organizationToken: OrganizationToken,
  ): Promise<User[]> {
    return await this.repository.find({
      where: { organizationToken, role: In(ENROLLED_CUSTOMER_USER_ROLES) },
    });
  }

  async findAllByTokens(
    userTokens: UserToken[],
    withDeleted = true,
  ): Promise<User[]> {
    return await this.repository.find({
      where: { token: In(userTokens) },
      order: { token: 'ASC' },
      withDeleted,
    });
  }

  findUsersFromGithub(
    organizationToken: OrganizationToken,
    githubEmails: string[],
    githubLogins: string[],
  ): Promise<User[]> {
    return this.repository.find({
      where: [
        { organizationToken, email: In(githubEmails) },
        { organizationToken, githubLogin: In(githubLogins) },
      ],
      order: { token: 'ASC' },
    });
  }

  async findOrganizationUsers(
    userTokens: UserToken[],
    organizationToken: OrganizationToken,
  ): Promise<User[]> {
    return await this.repository.find({
      where: { token: In(userTokens), organizationToken },
      relations: {
        teams: true,
      },
    });
  }

  async findAndCount(options: FindManyOptions<User>) {
    return await this.repository.findAndCount(options);
  }

  async findOne(
    options: FindOneOptions<User>,
    transactionalEntityManager?: TransactionalEntityManager,
  ) {
    const repository =
      transactionalEntityManager?.getRepository(User) ?? this.repository;

    return await repository.findOne(options);
  }

  async createUserTokenNameMap(
    userTokens: UserToken[],
  ): Promise<UserTokenNameMap> {
    const users = await this.findAllByTokens(userTokens);
    return createUserTokenNameMap(users);
  }

  async createUserMap(
    userTokens: UserToken[],
    existingUserMap: UserMap = {},
  ): Promise<UserMap> {
    const missingUserTokens = userTokens.filter(
      (userToken) => !existingUserMap[userToken],
    );
    const users = await this.findAllByTokens(missingUserTokens);
    populateUserMap(users, existingUserMap);
    return existingUserMap;
  }

  /**
   * @deprecated Use `DeactivationService` instead
   */
  async delete(userToken: UserToken) {
    this.logger.debug(`Deleting user ${userToken}`);
    await this.repository.softDelete({ token: userToken });
  }

  async isManager(userToken: UserToken): Promise<boolean> {
    const reportCount = await this.repository.count({
      where: {
        managerTokens: ArrayContains([userToken]),
      },
    });
    return reportCount > 0;
  }

  async getTeamMembers(
    currentUser: ISessionUserSnapshot,
    managerToken?: UserToken,
  ): Promise<IUser[]> {
    if (!managerToken) {
      return await this.getReports(
        currentUser.token,
        currentUser.organizationToken,
      );
    }
    const targetUser = await this.getOrganizationUser(
      managerToken,
      currentUser.organizationToken,
    );
    if (!targetUser || !isManagerOf(targetUser, currentUser.token)) {
      return [];
    }
    return await this.getReports(
      targetUser.token,
      targetUser.organizationToken,
    );
  }

  async getReports(
    managerToken: UserToken,
    organizationToken: OrganizationToken,
  ) {
    return await this.repository.find({
      where: {
        managerTokens: ArrayContains([managerToken]),
        role: In(ENROLLED_CUSTOMER_USER_ROLES),
      },
      order: {
        name: 'ASC',
      },
    });
  }

  async getReportTokens(
    managerToken: UserToken,
    organizationToken: OrganizationToken,
  ) {
    const reports = await this.repository.find({
      where: {
        managerTokens: ArrayContains([managerToken]),
        role: In(ENROLLED_CUSTOMER_USER_ROLES),
      },
      order: {
        name: 'ASC',
      },
    });
    return reports.map((report) => report.token);
  }

  async getSubOrganizationMembers(
    managerToken: UserToken,
    organizationToken: OrganizationToken,
  ): Promise<IOrganizationMember[]> {
    const customerUserRoles = ENROLLED_CUSTOMER_USER_ROLES.map(
      (role) => `'${role}'`,
    ).join(',');
    const results = await this.dataSource.query(
      `
      WITH RECURSIVE descendants AS (
        SELECT u1."token" as token, u1.name as name, u1."managerTokens" as "managerTokens", u1.email as email, u1.role as role, u1."slackImageUrl" as "slackImageUrl"
        FROM "user" u1 
        WHERE token = $1 AND "deletedDate" IS NULL AND role IN (${customerUserRoles})
        UNION
        SELECT u2.token, u2.name, u2."managerTokens", u2.email, u2.role, u2."slackImageUrl"
        FROM "user" u2
        JOIN descendants d ON d.token = ANY(u2."managerTokens")
        WHERE u2.role = ANY($2) AND "deletedDate" IS NULL AND u2.role IN (${customerUserRoles})
      )
      SELECT * FROM descendants;
    `,
      [managerToken, CUSTOMER_USER_ROLES],
    );

    return results
      .map((result) => ({
        token: result.token,
        name: result.name,
        managerTokens: result.managerTokens,
        slackImageUrl: result.slackImageUrl,
      }))
      .filter((member) => member.token !== managerToken);
  }

  async userReportsInto(
    userToken: UserToken,
    directorToken: UserToken,
    userTokensSeen = new Set<UserToken>(),
  ) {
    if (userToken === directorToken) {
      return true;
    }

    const user = await this.getByToken(userToken);
    if (hasManager(user) && !userTokensSeen.has(user.token)) {
      userTokensSeen.add(user.token);
      for (const managerToken of user?.managerTokens) {
        if (managerToken === directorToken) {
          return true;
        }

        const managerReportsInto = await this.userReportsInto(
          managerToken,
          directorToken,
          userTokensSeen,
        );
        if (managerReportsInto) {
          return true;
        }
      }
    }

    return false;
  }

  async getUserMap(
    organizationToken: OrganizationToken,
  ): Promise<Record<UserToken, IOrganizationMember>> {
    const customerUserRoles = ENROLLED_CUSTOMER_USER_ROLES.map(
      (role) => `'${role}'`,
    ).join(',');

    const results = await this.dataSource.query(
      ` SELECT u."token" as token, u."name" as name, u."managerTokens" as "managerTokens"
        FROM "user" u 
        WHERE "organizationToken" = $1
          AND "deletedDate" IS NULL
          AND "role" IN (${customerUserRoles});`,
      [organizationToken],
    );

    const managerMap: Record<UserToken, IOrganizationMember> = {};
    for (const result of results) {
      managerMap[result.token] = result;
    }
    return managerMap;
  }

  async saveAll(usersToUpdate: User[] = []) {
    for (const user of usersToUpdate) {
      user.email = user.email.toLowerCase();
    }
    return await this.repository.save(usersToUpdate);
  }

  async getByEmail(email: string) {
    return await this.repository
      .createQueryBuilder('user')
      .where('LOWER(user.email) = :email', { email: email.toLowerCase() })
      .getOne();
  }

  async getByOAuthEmail(email: string) {
    let user = await this.getByEmail(email);
    if (!user) {
      user = await this.repository
        .createQueryBuilder('user')
        .where('LOWER(user.googleEmail) = :email', {
          email: email.toLowerCase(),
        })
        .getOne();
    }
    return user;
  }

  async getByLoginToken(token: string) {
    const loginToken = await this.loginTokens.findOne({
      where: { token },
      relations: { user: true },
    });

    return loginToken?.user;
  }

  async createLoginToken(userToken: UserToken) {
    const user = await this.getByToken(userToken);
    const token = LoginToken.generateToken();
    await this.loginTokens.insert({
      token,
      user,
    });

    return token;
  }

  async createLoginCode(userToken: UserToken) {
    const user = await this.getByToken(userToken);
    const token = LoginToken.generateToken();
    const code = randomstring.generate({
      charset: 'numeric',
      length: 6,
    });
    await this.loginTokens.insert({
      token,
      user,
      code,
    });

    return code;
  }

  async useLoginCode(userToken: UserToken, code: string) {
    const loginToken = await this.loginTokens
      .createQueryBuilder()
      .where({
        userToken: Equal(userToken),
        code: Equal(code),
      })
      .andWhere('"createdDate" > NOW() - INTERVAL \'15 minutes\'')
      .getOne();

    if (!loginToken) {
      return false;
    }

    await this.loginTokens.softDelete({ token: loginToken.token });
    return true;
  }

  async randomUserTokens(
    numberOfTokens: number,
    organizationToken: OrganizationToken,
  ) {
    const results = await this.repository
      .createQueryBuilder()
      .select('u.token as token')
      .from(User, 'u')
      .where({ organizationToken })
      .orderBy('RANDOM()')
      .limit(numberOfTokens)
      .execute();
    return results.map((result) => result.token);
  }

  async exportUserList(organizationToken: OrganizationToken) {
    return await this.dataSource.transaction(async (entityManager) => {
      const repository = entityManager.getRepository(User);
      const users = await repository.find({
        where: {
          organizationToken: Equal(organizationToken),
          role: In(ENROLLED_CUSTOMER_USER_ROLES),
        },
        relations: ['teams', 'teams.manager'],
        order: {
          email: 'ASC',
        },
      });

      const contents = generateExportUserListXlsx(
        await this.generateUserListForExport(users),
      );

      const now = new Date();
      const name = `Employee List - ${dateString(now)}`;

      return {
        name,
        contents,
      };
    });
  }

  async generateUserListForExport(users: User[]): Promise<IUserListRow[]> {
    const userListRows: IUserListRow[] = [];
    for (const user of users) {
      const primaryTeam =
        user.teams && user.teams.length > 0 ? user.teams[0] : null;
      const managerEmail = primaryTeam?.manager?.email ?? '';
      const managerName = primaryTeam?.manager?.name ?? '';
      const userListRow = {
        email: user.email,
        name: user.name,
        managerEmail,
        managerName,
      };
      userListRows.push(userListRow);
    }

    return userListRows;
  }
}

export const isNotAdmin = (user: IUser) =>
  ![UserRole.ADMIN, UserRole.HR_ADMIN].includes(user?.role);
