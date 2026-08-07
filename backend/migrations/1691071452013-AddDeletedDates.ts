import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDeletedDates1691071452013 implements MigrationInterface {
  name = 'AddDeletedDates1691071452013';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback" ADD "deletedDate" TIMESTAMP`,
    );
    await queryRunner.query(`ALTER TABLE "user" ADD "deletedDate" TIMESTAMP`);
    await queryRunner.query(`ALTER TABLE "task" ADD "deletedDate" TIMESTAMP`);
    await queryRunner.query(
      `ALTER TABLE "suggested_entry" ADD "deletedDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "suggested_entry" DROP COLUMN "deletedDate"`,
    );
    await queryRunner.query(`ALTER TABLE "task" DROP COLUMN "deletedDate"`);
    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "deletedDate"`);
    await queryRunner.query(`ALTER TABLE "feedback" DROP COLUMN "deletedDate"`);
  }
}
