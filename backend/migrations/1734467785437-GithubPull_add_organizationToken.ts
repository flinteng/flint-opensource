import { MigrationInterface, QueryRunner } from 'typeorm';

export class GithubPullAddOrganizationToken1734467785437
  implements MigrationInterface
{
  name = 'GithubPullAddOrganizationToken1734467785437';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "github_pull" ADD "organizationToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "github_pull" ADD CONSTRAINT "fk_github_pull_organizationToken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "github_pull" DROP CONSTRAINT "fk_github_pull_organizationToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "github_pull" DROP COLUMN "organizationToken"`,
    );
  }
}
