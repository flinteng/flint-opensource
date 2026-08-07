import { MigrationInterface, QueryRunner } from 'typeorm';

export class SuggestedEntryAddGithubPullRequestUrl1698245551366
  implements MigrationInterface
{
  name = 'SuggestedEntryAddGithubPullRequestUrl1698245551366';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "suggested_entry" ADD "githubPullRequestUrl" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "suggested_entry" DROP COLUMN "githubPullRequestUrl"`,
    );
  }
}
