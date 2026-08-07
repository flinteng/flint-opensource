import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserAddOrganizationTokenSlackIdIdx1694109636212
  implements MigrationInterface
{
  name = 'UserAddOrganizationTokenSlackIdIdx1694109636212';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE INDEX "idx_user_organizationToken_slackId" ON "user" ("organizationToken", "slackId") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "public"."idx_user_organizationToken_slackId"`,
    );
  }
}
