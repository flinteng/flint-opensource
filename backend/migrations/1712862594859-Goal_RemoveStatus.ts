import { MigrationInterface, QueryRunner } from 'typeorm';

export class GoalRemoveStatus1712862594859 implements MigrationInterface {
  name = 'GoalRemoveStatus1712862594859';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "goal" DROP COLUMN "status"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "goal" ADD "status" character varying`,
    );
  }
}
