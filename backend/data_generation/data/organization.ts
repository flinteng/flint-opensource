import { generateToken } from '@backend/common/generateToken';
import { OrganizationToken, UserToken } from '@shared/types';

import { CreateUserRequest, TestDataClient } from '../test_data_client';
import { TestUser } from './user';

export type UserSpec = Omit<CreateUserRequest, 'organizationToken' | 'email'>;

export interface TestOrganization {
  readonly token: OrganizationToken;
  createUser: (
    spec: Omit<UserSpec, 'organizationToken' | 'email'>,
  ) => Promise<TestUser>;
  loadUser: (userToken: UserToken) => Promise<TestUser>;
  createTeam: (manager: TestUser, reports: TestUser[]) => Promise<void>;
  triggerReflection: (
    manager: TestUser,
    startDate: Date,
    endDate: Date,
  ) => Promise<void>;
}

export class RealTestOrganization implements TestOrganization {
  constructor(
    readonly token: OrganizationToken,
    private readonly testDataClient: TestDataClient,
  ) {}

  async createUser(spec: UserSpec): Promise<TestUser> {
    const [first, last] = spec.name.split(' ');
    const email = `${first ?? randomString()}.${
      last ?? randomString()
    }.${randomString()}@example.com`;

    return await this.testDataClient.createUser({
      ...spec,
      email,
      organizationToken: this.token,
    });
  }

  async loadUser(userToken: UserToken): Promise<TestUser> {
    return await this.testDataClient.loadUser(userToken);
  }

  async createTeam(manager: TestUser, reports: TestUser[]): Promise<void> {
    return await this.testDataClient.createTeam(this, manager, reports);
  }

  async triggerReflection(
    manager: TestUser,
    startDate: Date,
    endDate: Date,
  ): Promise<void> {
    return await this.testDataClient.triggerReflection(
      manager,
      startDate,
      endDate,
    );
  }
}

const randomString = generateToken<string>('', 10);
