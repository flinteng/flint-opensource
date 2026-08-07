import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionScheduleEventAddDraftDateAddTaskDate1700544439630
  implements MigrationInterface
{
  name = 'ReflectionScheduleEventAddDraftDateAddTaskDate1700544439630';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection_schedule_event" ADD "draftDate" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection_schedule_event" ADD "taskDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection_schedule_event" DROP COLUMN "taskDate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection_schedule_event" DROP COLUMN "draftDate"`,
    );
  }
}
