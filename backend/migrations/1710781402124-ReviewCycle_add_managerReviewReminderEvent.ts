import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReviewCycleAddManagerReviewReminderEvent1710781402124
  implements MigrationInterface
{
  name = 'ReviewCycleAddManagerReviewReminderEvent1710781402124';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "managerReviewReminderEventToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD CONSTRAINT "UQ_f4ed57ea45540fd3db9f1673114" UNIQUE ("managerReviewReminderEventToken")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP CONSTRAINT "FK_f4ed57ea45540fd3db9f1673114"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP CONSTRAINT "UQ_f4ed57ea45540fd3db9f1673114"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "managerReviewReminderEventToken"`,
    );
  }
}
