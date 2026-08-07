import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserAddShowTourFlags1698955640596 implements MigrationInterface {
  name = 'UserAddShowTourFlags1698955640596';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ADD "showSlackJournalEntryTour" boolean NOT NULL DEFAULT true`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" ADD "showSlackSuggestedEntryTour" boolean NOT NULL DEFAULT true`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN "showSlackSuggestedEntryTour"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN "showSlackJournalEntryTour"`,
    );
  }
}
