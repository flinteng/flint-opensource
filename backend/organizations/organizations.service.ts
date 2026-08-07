import { User } from '@backend/users/user.entity';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import {
  IOrganization,
  ISearchResults,
  OrganizationToken,
} from '@shared/types';
import {
  And,
  DataSource,
  Equal,
  FindManyOptions,
  FindOptionsWhere,
  IsNull,
  Not,
} from 'typeorm';

import { Organization } from './organization.entity';

@Injectable()
export class OrganizationsService {
  private readonly logger = new Logger(OrganizationsService.name);

  constructor(private readonly dataSource: DataSource) {}

  private get repository() {
    return this.dataSource.getRepository(Organization);
  }

  async insert(attributes: Partial<Organization>): Promise<IOrganization> {
    return await this.repository.save({
      ...attributes,
      token: Organization.generateToken(),
    });
  }

  async update(orgToken: OrganizationToken, attributes: Partial<Organization>) {
    await this.repository
      .createQueryBuilder()
      .update(Organization)
      .set(attributes)
      .where('token = :orgToken', { orgToken })
      .execute();
    return await this.getByToken(orgToken);
  }

  async activate(orgToken: OrganizationToken) {
    return await this.update(orgToken, {
      activationDate: new Date(),
    });
  }

  async deactivate(orgToken: OrganizationToken) {
    return await this.update(orgToken, { activationDate: null });
  }

  async getByGithubInstallation(
    installationId: number,
  ): Promise<IOrganization | null> {
    return await this.repository.findOne({
      where: {
        githubInstallationId: And(Equal(installationId), Not(IsNull())),
      },
    });
  }

  async getByToken(token: OrganizationToken): Promise<Organization> {
    if (!token) {
      throw new BadRequestException();
    }

    return await this.repository.findOne({
      where: { token: Equal(token) },
    });
  }

  async findWhere(
    skip: number,
    limit: number,
    where?: FindOptionsWhere<Organization>,
  ): Promise<ISearchResults<IOrganization>> {
    const [results, total] = await this.repository.findAndCount({
      skip,
      take: limit,
      order: {
        name: 'ASC',
      },
      where,
    });
    return { results, total };
  }

  find(options: FindManyOptions<Organization>) {
    return this.repository.find(options);
  }

  async delete(organizationToken: OrganizationToken) {
    this.logger.debug(`Deleting organization ${organizationToken}`);
    await this.dataSource.transaction(async (entityManager) => {
      const organizationRepository = entityManager.getRepository(Organization);
      const userRepository = entityManager.getRepository(User);
      await organizationRepository.softDelete({ token: organizationToken });
      await userRepository.softDelete({ organizationToken });
    });
  }
}
