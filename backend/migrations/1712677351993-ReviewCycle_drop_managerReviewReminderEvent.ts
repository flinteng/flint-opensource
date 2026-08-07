import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReviewCycleDropManagerReviewReminderEvent1712677351993
  implements MigrationInterface
{
  name = 'ReviewCycleDropManagerReviewReminderEvent1712677351993';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP CONSTRAINT "UQ_f4ed57ea45540fd3db9f1673114"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "managerReviewReminderEventToken"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "managerReviewReminderEventToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD CONSTRAINT "UQ_f4ed57ea45540fd3db9f1673114" UNIQUE ("managerReviewReminderEventToken")`,
    );
  }
}
