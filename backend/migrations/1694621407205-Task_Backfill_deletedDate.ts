import { MigrationInterface, QueryRunner } from 'typeorm';

// Fixes https://flintorgworkspace.slack.com/archives/C04LUGWUXTN/p1694613895231739
export class TaskBackfillDeletedDate1694621407205
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Soft delete task when impact is already soft deleted.
    await queryRunner.query(
      `UPDATE "task" t SET "deletedDate" = i."deletedDate" 
      FROM "impact" i 
      WHERE t."impactToken" = i."token" AND i."deletedDate" IS NOT NULL`,
    );

    // Soft delete task when impact was hard deleted in the past. This should be fine
    // since the task table will eventually be removed and replaced by
    // feedback_requests.
    await queryRunner.query(
      `UPDATE "task" t SET "deletedDate" = NOW() 
        WHERE t."type" = 'IMPACT_ENTRY_FEEDBACK'
        AND t."impactToken" IS NULL;
    `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // not safe to revert.
  }
}
