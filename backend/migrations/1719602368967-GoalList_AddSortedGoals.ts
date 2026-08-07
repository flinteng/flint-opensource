import { MigrationInterface, QueryRunner } from 'typeorm';

export class GoalListAddSortedGoals1719602368967 implements MigrationInterface {
  name = 'GoalListAddSortedGoals1719602368967';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "goal_list" ADD "sortedGoals" character varying array NOT NULL DEFAULT '{}'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "goal_list" DROP COLUMN "sortedGoals"`,
    );
  }
}
