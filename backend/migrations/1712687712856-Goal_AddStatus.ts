import { MigrationInterface, QueryRunner } from 'typeorm';

export class GoalAddStatus1712687712856 implements MigrationInterface {
  name = 'GoalAddStatus1712687712856';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "goal" ADD "status" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "goal" DROP COLUMN "status"`);
  }
}
