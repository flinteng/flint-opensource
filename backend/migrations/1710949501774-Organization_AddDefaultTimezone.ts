import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizationAddDefaultTimezone1710949501774
  implements MigrationInterface
{
  name = 'OrganizationAddDefaultTimezone1710949501774';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" ADD "defaultTimezone" character varying NOT NULL DEFAULT 'America/New_York'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "defaultTimezone"`,
    );
  }
}
