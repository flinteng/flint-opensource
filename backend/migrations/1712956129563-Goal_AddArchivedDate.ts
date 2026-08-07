import { MigrationInterface, QueryRunner } from 'typeorm';

export class GoalAddArchivedDate1712956129563 implements MigrationInterface {
  name = 'GoalAddArchivedDate1712956129563';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "goal" ADD "archivedDate" TIMESTAMP`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "goal" DROP COLUMN "archivedDate"`);
  }
}
