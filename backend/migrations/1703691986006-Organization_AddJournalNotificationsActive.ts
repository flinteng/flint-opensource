import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizationAddJournalNotificationsActive1703691986006
  implements MigrationInterface
{
  name = 'OrganizationAddJournalNotificationsActive1703691986006';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" ADD "journalNotificationsActive" boolean NOT NULL DEFAULT true`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "journalNotificationsActive"`,
    );
  }
}
