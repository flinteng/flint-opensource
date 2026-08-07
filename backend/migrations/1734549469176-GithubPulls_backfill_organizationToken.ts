import { MigrationInterface, QueryRunner } from 'typeorm';

export class GithubPullsBackfillOrganizationToken1734549469176
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
UPDATE public."github_pull" AS gp
SET "organizationToken" = o."token"
FROM public."organization" AS o
WHERE gp."installationId" = o."githubInstallationId"
AND gp."organizationToken" IS NULL; 
`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // can not be safely reverted.
  }
}
