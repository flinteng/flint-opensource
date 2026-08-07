import { MigrationInterface, QueryRunner } from 'typeorm';

export class TaskAddReminderDates1679428142408 implements MigrationInterface {
  name = 'TaskAddReminderDates1679428142408';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "task" ADD "firstReminderSentDate" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" ADD "secondReminderSentDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "task" DROP COLUMN "secondReminderSentDate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" DROP COLUMN "firstReminderSentDate"`,
    );
  }
}
