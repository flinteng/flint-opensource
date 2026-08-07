import { MigrationInterface, QueryRunner } from 'typeorm';

export class SurveyCycleAddScheduledEvents1710528799253
  implements MigrationInterface
{
  name = 'SurveyCycleAddScheduledEvents1710528799253';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD "startEventToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD CONSTRAINT "UQ_60023947164291101e6d8a52f57" UNIQUE ("startEventToken")`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD "endEventToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD CONSTRAINT "UQ_504e78d6aaaa9673c7ead75765a" UNIQUE ("endEventToken")`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD CONSTRAINT "FK_60023947164291101e6d8a52f57" FOREIGN KEY ("startEventToken") REFERENCES "scheduled_event"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD CONSTRAINT "FK_504e78d6aaaa9673c7ead75765a" FOREIGN KEY ("endEventToken") REFERENCES "scheduled_event"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP CONSTRAINT "FK_504e78d6aaaa9673c7ead75765a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP CONSTRAINT "FK_60023947164291101e6d8a52f57"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP CONSTRAINT "UQ_504e78d6aaaa9673c7ead75765a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP COLUMN "endEventToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP CONSTRAINT "UQ_60023947164291101e6d8a52f57"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP COLUMN "startEventToken"`,
    );
  }
}
