import { MigrationInterface, QueryRunner } from 'typeorm';

export class TaskAddDeclinedDate1682108780289 implements MigrationInterface {
  name = 'TaskAddDeclinedDate1682108780289';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "task" ADD "declinedDate" TIMESTAMP`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "task" DROP COLUMN "declinedDate"`);
  }
}
