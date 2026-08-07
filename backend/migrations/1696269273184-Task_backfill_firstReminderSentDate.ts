import { MigrationInterface, QueryRunner } from 'typeorm';

export class TaskBackfillFirstReminderSentDate1696269273184
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`update task set "firstReminderSentDate" = NOW()
where task."createdDate" <= '2023-09-01 00:00:00.00'
and "type" = 'IMPACT_ENTRY_FEEDBACK'
and "completedDate" is null
and "firstReminderSentDate" is null
and "deletedDate" is null`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // can not be safely rolled back.
  }
}
