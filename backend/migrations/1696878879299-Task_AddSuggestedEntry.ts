import { MigrationInterface, QueryRunner } from 'typeorm';

export class TaskAddSuggestedEntry1696878879299 implements MigrationInterface {
  name = 'TaskAddSuggestedEntry1696878879299';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "task" ADD "suggestedEntryToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" ADD CONSTRAINT "UQ_c662653c2ec462e85a3738a8a5d" UNIQUE ("suggestedEntryToken")`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" ADD CONSTRAINT "FK_c662653c2ec462e85a3738a8a5d" FOREIGN KEY ("suggestedEntryToken") REFERENCES "suggested_entry"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "task" DROP CONSTRAINT "FK_c662653c2ec462e85a3738a8a5d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" DROP CONSTRAINT "UQ_c662653c2ec462e85a3738a8a5d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" DROP COLUMN "suggestedEntryToken"`,
    );
  }
}
