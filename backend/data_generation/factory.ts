import { Injectable } from '@nestjs/common';
import { OrganizationToken } from '@shared/types';

import { TestOrganization } from './data/organization';
import { TestDataClient } from './test_data_client';

@Injectable()
export class TestDataFactory {
  constructor(private readonly testDataClient: TestDataClient) {}

  async loadOrganization(
    organizationToken: OrganizationToken,
  ): Promise<TestOrganization> {
    return await this.testDataClient.loadOrganization(organizationToken);
  }

  async createOrganization(
    name: string,
    sandboxMode = true,
  ): Promise<TestOrganization> {
    return await this.testDataClient.createOrganization(name, sandboxMode);
  }
}
