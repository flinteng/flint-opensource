import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizationRemoveGithubIntegrationEnabled1689957098366
  implements MigrationInterface
{
  name = 'OrganizationRemoveGithubIntegrationEnabled1689957098366';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "githubIntegrationEnabled"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" ADD "githubIntegrationEnabled" boolean NOT NULL DEFAULT false`,
    );
  }
}
