import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionScheduleEventAddTaskCreatedDate1700514951146
  implements MigrationInterface
{
  name = 'ReflectionScheduleEventAddTaskCreatedDate1700514951146';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection_schedule_event" ADD "taskCreatedDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection_schedule_event" DROP COLUMN "taskCreatedDate"`,
    );
  }
}
