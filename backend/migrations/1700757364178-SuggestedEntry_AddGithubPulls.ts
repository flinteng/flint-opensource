import { MigrationInterface, QueryRunner } from 'typeorm';

export class SuggestedEntryAddGithubPulls1700757364178
  implements MigrationInterface
{
  name = 'SuggestedEntryAddGithubPulls1700757364178';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "suggested_entry_github_pulls_github_pull" ("suggestedEntryToken" character varying NOT NULL, "githubPullToken" character varying NOT NULL, CONSTRAINT "PK_f9cbadd2e56012e8b8209726ff9" PRIMARY KEY ("suggestedEntryToken", "githubPullToken"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_60df9edb9b9f402d77e0e6bd05" ON "suggested_entry_github_pulls_github_pull" ("suggestedEntryToken") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_e946831be0a1ff96adf79ccca2" ON "suggested_entry_github_pulls_github_pull" ("githubPullToken") `,
    );
    await queryRunner.query(
      `ALTER TABLE "suggested_entry" DROP COLUMN "githubPullRequestUrl"`,
    );
    await queryRunner.query(
      `ALTER TABLE "suggested_entry_github_pulls_github_pull" ADD CONSTRAINT "FK_60df9edb9b9f402d77e0e6bd05e" FOREIGN KEY ("suggestedEntryToken") REFERENCES "suggested_entry"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "suggested_entry_github_pulls_github_pull" ADD CONSTRAINT "FK_e946831be0a1ff96adf79ccca22" FOREIGN KEY ("githubPullToken") REFERENCES "github_pull"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "suggested_entry_github_pulls_github_pull" DROP CONSTRAINT "FK_e946831be0a1ff96adf79ccca22"`,
    );
    await queryRunner.query(
      `ALTER TABLE "suggested_entry_github_pulls_github_pull" DROP CONSTRAINT "FK_60df9edb9b9f402d77e0e6bd05e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "suggested_entry" ADD "githubPullRequestUrl" character varying`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_e946831be0a1ff96adf79ccca2"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_60df9edb9b9f402d77e0e6bd05"`,
    );
    await queryRunner.query(
      `DROP TABLE "suggested_entry_github_pulls_github_pull"`,
    );
  }
}
