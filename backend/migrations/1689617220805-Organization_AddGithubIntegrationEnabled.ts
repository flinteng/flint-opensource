import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizationAddGithubIntegrationEnabled1689617220805
  implements MigrationInterface
{
  name = 'OrganizationAddGithubIntegrationEnabled1689617220805';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" ADD "githubIntegrationEnabled" boolean NOT NULL DEFAULT false`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "githubIntegrationEnabled"`,
    );
  }
}
