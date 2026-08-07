import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionScheduleEventBackfillDraftDateBackfillTaskDate1700544508769
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`update "reflection_schedule_event" rse
    set "draftDate" = "endDate"`);
    await queryRunner.query(`update "reflection_schedule_event" rse
    set "taskDate" = "endDate"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // can not be safely reversed.
  }
}
