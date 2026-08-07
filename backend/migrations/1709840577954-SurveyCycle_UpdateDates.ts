import { MigrationInterface, QueryRunner } from 'typeorm';

export class SurveyCycleUpdateDates1709840577954 implements MigrationInterface {
  name = 'SurveyCycleUpdateDates1709840577954';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD "startHour" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD "startTimezone" character varying`,
    );
    await queryRunner.query(`ALTER TABLE "survey_cycle" ADD "endHour" integer`);
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD "endTimezone" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP COLUMN "startDate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD "startDate" character varying`,
    );
    await queryRunner.query(`ALTER TABLE "survey_cycle" DROP COLUMN "endDate"`);
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD "endDate" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "survey_cycle" DROP COLUMN "endDate"`);
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD "endDate" TIMESTAMP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP COLUMN "startDate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD "startDate" TIMESTAMP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP COLUMN "endTimezone"`,
    );
    await queryRunner.query(`ALTER TABLE "survey_cycle" DROP COLUMN "endHour"`);
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP COLUMN "startTimezone"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP COLUMN "startHour"`,
    );
  }
}
