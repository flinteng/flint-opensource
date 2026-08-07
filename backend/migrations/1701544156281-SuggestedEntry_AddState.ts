import { MigrationInterface, QueryRunner } from 'typeorm';

export class SuggestedEntryAddState1701544156281 implements MigrationInterface {
  name = 'SuggestedEntryAddState1701544156281';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "suggested_entry" ADD "state" character varying NOT NULL DEFAULT 'READY'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "suggested_entry" DROP COLUMN "state"`,
    );
  }
}
