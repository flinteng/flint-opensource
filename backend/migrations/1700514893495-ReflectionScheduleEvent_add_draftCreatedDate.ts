import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionScheduleEventAddDraftCreatedDate1700514893495
  implements MigrationInterface
{
  name = 'ReflectionScheduleEventAddDraftCreatedDate1700514893495';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection_schedule_event" ADD "draftCreatedDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection_schedule_event" DROP COLUMN "draftCreatedDate"`,
    );
  }
}
