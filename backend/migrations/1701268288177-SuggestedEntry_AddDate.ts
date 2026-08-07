import { MigrationInterface, QueryRunner } from 'typeorm';

export class SuggestedEntryAddDate1701268288177 implements MigrationInterface {
  name = 'SuggestedEntryAddDate1701268288177';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "suggested_entry" ADD "date" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "suggested_entry" DROP COLUMN "date"`);
  }
}
