import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionScheduleEventNotNullDraftDateNotNullTaskDate1700590836488
  implements MigrationInterface
{
  name = 'ReflectionScheduleEventNotNullDraftDateNotNullTaskDate1700590836488';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection_schedule_event" ALTER COLUMN "draftDate" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection_schedule_event" ALTER COLUMN "taskDate" SET NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection_schedule_event" ALTER COLUMN "taskDate" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection_schedule_event" ALTER COLUMN "draftDate" DROP NOT NULL`,
    );
  }
}
