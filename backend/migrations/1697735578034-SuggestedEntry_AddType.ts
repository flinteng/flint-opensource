import { MigrationInterface, QueryRunner } from 'typeorm';

export class SuggestedEntryAddType1697735578034 implements MigrationInterface {
  name = 'SuggestedEntryAddType1697735578034';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "suggested_entry" ADD "type" character varying NOT NULL DEFAULT 'USER'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "suggested_entry" DROP COLUMN "type"`);
  }
}
