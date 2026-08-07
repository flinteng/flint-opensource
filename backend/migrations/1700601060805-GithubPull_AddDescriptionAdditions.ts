import { MigrationInterface, QueryRunner } from 'typeorm';

export class GithubPullAddDescriptionAdditions1700601060805
  implements MigrationInterface
{
  name = 'GithubPullAddDescriptionAdditions1700601060805';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "github_pull" ADD "description" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "github_pull" ADD "additions" integer`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "github_pull" DROP COLUMN "additions"`,
    );
    await queryRunner.query(
      `ALTER TABLE "github_pull" DROP COLUMN "description"`,
    );
  }
}
