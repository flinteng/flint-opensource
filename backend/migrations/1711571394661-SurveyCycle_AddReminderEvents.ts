import { MigrationInterface, QueryRunner } from 'typeorm';

export class SurveyCycleAddReminderEvents1711571394661
  implements MigrationInterface
{
  name = 'SurveyCycleAddReminderEvents1711571394661';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD "reminderEventToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD CONSTRAINT "UQ_23c127bc878c6d37523043dc8e2" UNIQUE ("reminderEventToken")`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD "finalReminderEventToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD CONSTRAINT "UQ_1390ebda36c06baae79b95fbb71" UNIQUE ("finalReminderEventToken")`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD CONSTRAINT "FK_23c127bc878c6d37523043dc8e2" FOREIGN KEY ("reminderEventToken") REFERENCES "scheduled_event"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD CONSTRAINT "FK_1390ebda36c06baae79b95fbb71" FOREIGN KEY ("finalReminderEventToken") REFERENCES "scheduled_event"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP CONSTRAINT "FK_1390ebda36c06baae79b95fbb71"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP CONSTRAINT "FK_23c127bc878c6d37523043dc8e2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP CONSTRAINT "UQ_1390ebda36c06baae79b95fbb71"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP COLUMN "finalReminderEventToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP CONSTRAINT "UQ_23c127bc878c6d37523043dc8e2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP COLUMN "reminderEventToken"`,
    );
  }
}
