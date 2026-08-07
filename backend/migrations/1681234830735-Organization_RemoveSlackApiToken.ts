import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizationRemoveSlackApiToken1681234830735
  implements MigrationInterface
{
  name = 'OrganizationRemoveSlackApiToken1681234830735';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "slackApiToken"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" ADD "slackApiToken" character varying`,
    );
  }
}
