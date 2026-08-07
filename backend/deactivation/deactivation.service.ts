import { Injectable, Logger } from '@nestjs/common';
import { OrganizationToken, UserToken } from '@shared/types';
import { DataSource, EntityManager } from 'typeorm';

export type Deactivator = (
  userToken: UserToken,
  organizationToken: OrganizationToken | undefined,
  entityManager: EntityManager,
) => Promise<void>;

@Injectable()
export class DeactivationService {
  private readonly logger = new Logger(DeactivationService.name);

  private readonly deactivators: Deactivator[] = [];

  constructor(private readonly datasource: DataSource) {}

  async deactivateUser(
    userToken: UserToken,
    organizationToken: OrganizationToken,
  ) {
    await this.datasource.transaction(async (entityManager) => {
      this.logger.log(
        `Deactivating user ${userToken} with ${this.deactivators.length} deactivators`,
      );
      for (const deactivator of this.deactivators) {
        await deactivator(userToken, organizationToken, entityManager);
      }
    });
  }

  addDeactivator(deactivator: Deactivator) {
    this.deactivators.push(deactivator);
  }
}
