import { MigrationInterface, QueryRunner } from 'typeorm';

export class GoalListAddArchivedDate1719239765002
  implements MigrationInterface
{
  name = 'GoalListAddArchivedDate1719239765002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "goal_list_goals_goal" DROP CONSTRAINT "FK_2cbba49da71cf86258a6a6d27d9"`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal_list" ADD "archivedDate" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal" ALTER COLUMN "state" SET DEFAULT 'ON_TRACK'`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal_list_goals_goal" ADD CONSTRAINT "FK_2cbba49da71cf86258a6a6d27d9" FOREIGN KEY ("goalToken") REFERENCES "goal"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "goal_list_goals_goal" DROP CONSTRAINT "FK_2cbba49da71cf86258a6a6d27d9"`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal" ALTER COLUMN "state" SET DEFAULT 'OPEN'`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal_list" DROP COLUMN "archivedDate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal_list_goals_goal" ADD CONSTRAINT "FK_2cbba49da71cf86258a6a6d27d9" FOREIGN KEY ("goalToken") REFERENCES "goal"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }
}
