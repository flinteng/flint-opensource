import { Avatar } from '@backend/data_generation/data/avatar';
import { TestGoal } from '@backend/data_generation/data/goal';
import { TestOrganization } from '@backend/data_generation/data/organization';
import { TestUser } from '@backend/data_generation/data/user';
import { TestDataFactory } from '@backend/data_generation/factory';
import { OrganizationsService } from '@backend/organizations/organizations.service';
import { Injectable } from '@nestjs/common';
import { UserRole } from '@shared/types';

import { SandboxCarmen } from './carmen';
import { SandboxColin } from './colin';
import { SandboxJamal } from './jamal';
import { SandboxLaura } from './laura';
import { SandboxLisa } from './lisa';
import { SandboxMalcolm } from './malcolm';
import { SandboxMaya } from './maya';

export interface SandboxData {
  organization: TestOrganization;
  goals: OrganizationGoals;
  users: SandboxUsers;
  creationDate: Date;
}

export interface SandboxUsers {
  carmen: TestUser;
  colin: TestUser;
  jamal: TestUser;
  laura: TestUser;
  lisa: TestUser;
  malcolm: TestUser;
  marshall: TestUser;
  maya: TestUser;
}

export interface OrganizationGoals {
  // Achieve 99% operational efficiency
  operationalEfficiency: TestGoal;

  // Culture of Feedback
  cultureOfFeedback: TestGoal;

  // Continuous Personal and Professional Growth
  growth: TestGoal;
}

@Injectable()
export class SandboxService {
  constructor(
    private readonly testDataFactory: TestDataFactory,
    private readonly organizationService: OrganizationsService,
  ) {}

  async createSandbox(name: string, managerName: string, reportName: string) {
    const now = new Date();
    const sandbox = await this.testDataFactory.createOrganization(name, true);
    const users = await this.createUsers(sandbox, managerName, reportName);
    await this.setupTeams(sandbox, users);
    const goals = await this.setupOrganizationGoals(users);
    const sandboxData = {
      organization: sandbox,
      users,
      goals,
      creationDate: now,
    };
    const sandboxActors = {
      maya: new SandboxMaya(sandboxData),
      colin: new SandboxColin(sandboxData),
      jamal: new SandboxJamal(sandboxData),
      lisa: new SandboxLisa(sandboxData),
      carmen: new SandboxCarmen(sandboxData),
      laura: new SandboxLaura(users),
      malcolmn: new SandboxMalcolm(users),
    };

    await Promise.all(Object.values(sandboxActors).map((u) => u.setup()));

    // Reflection set up happens after initial setup since we want
    // the reflections to include all accomplishments.
    await sandboxActors.carmen.setupReflections();
    await sandboxActors.maya.setupReflections();

    return await this.organizationService.getByToken(sandbox.token);
  }

  private async setupOrganizationGoals(
    users: SandboxUsers,
  ): Promise<OrganizationGoals> {
    const { carmen, maya, lisa, jamal, colin } = users;
    const operationalEfficiency = await carmen.createGoal({
      title: 'Achieve 99% operational efficiency',
      content: '',
      isPublic: true,
      assignedUsers: [maya.token, lisa.token, jamal.token, colin.token],
    });
    const cultureOfFeedback = await carmen.createGoal({
      title: 'Culture of Feedback',
      content: '',
      isPublic: true,
      assignedUsers: [maya.token, lisa.token, jamal.token, colin.token],
    });
    const growth = await carmen.createGoal({
      title: 'Continuous Personal and Professional Growth',
      content: '',
      isPublic: true,
      assignedUsers: [maya.token, lisa.token, jamal.token, colin.token],
    });

    return {
      operationalEfficiency,
      cultureOfFeedback,
      growth,
    };
  }

  private async setupTeams(sandbox: TestOrganization, users: SandboxUsers) {
    await sandbox.createTeam(users.maya, [
      users.colin,
      users.jamal,
      users.lisa,
    ]);
    await sandbox.createTeam(users.carmen, [
      users.laura,
      users.malcolm,
      users.marshall,
      users.maya,
    ]);
  }

  private async createUsers(
    sandbox: TestOrganization,
    managerName: string,
    reportName: string,
  ): Promise<SandboxUsers> {
    const common = {
      role: UserRole.ENROLLED,
    };

    return {
      carmen: await sandbox.createUser({
        ...common,
        name: 'Carmen Rodriguez',
        role: UserRole.ADMIN,
        slackImageUrl: Avatar.CARMEN,
      }),
      colin: await sandbox.createUser({
        ...common,
        name: 'Colin Mitchel',
        slackImageUrl: Avatar.COLIN,
      }),
      jamal: await sandbox.createUser({
        ...common,
        name: 'Jamal Wright',
        slackImageUrl: Avatar.JAMAL,
      }),
      laura: await sandbox.createUser({
        ...common,
        name: 'Laura Thompson',
        slackImageUrl: Avatar.LAURA,
      }),
      lisa: await sandbox.createUser({
        ...common,
        name: reportName ?? 'Lisa Nguyen',
        slackImageUrl: Avatar.LISA,
      }),
      malcolm: await sandbox.createUser({
        ...common,
        name: 'Malcolm Patel',
        slackImageUrl: Avatar.MALCOLM,
      }),
      marshall: await sandbox.createUser({
        ...common,
        name: 'Marshall Kim',
        slackImageUrl: Avatar.MARSHALL,
      }),
      maya: await sandbox.createUser({
        ...common,
        name: managerName ?? 'Maya Singh',
        slackImageUrl: Avatar.MAYA,
      }),
    };
  }
}
