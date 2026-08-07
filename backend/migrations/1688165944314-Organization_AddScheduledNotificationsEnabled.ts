import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizationAddScheduledNotificationsEnabled1688165944314
  implements MigrationInterface
{
  name = 'OrganizationAddScheduledNotificationsEnabled1688165944314';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" ADD "scheduledNotificationsEnabled" boolean NOT NULL DEFAULT false`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "scheduledNotificationsEnabled"`,
    );
  }
}
