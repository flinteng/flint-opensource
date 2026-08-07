import { MigrationInterface, QueryRunner } from 'typeorm';

export class GithubPullAddMergedDate1700601220062
  implements MigrationInterface
{
  name = 'GithubPullAddMergedDate1700601220062';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "github_pull" ADD "mergedDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "github_pull" DROP COLUMN "mergedDate"`,
    );
  }
}
