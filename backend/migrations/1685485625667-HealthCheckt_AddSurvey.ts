import { MigrationInterface, QueryRunner } from 'typeorm';

export class HealthChecktAddSurvey1685485625667 implements MigrationInterface {
  name = 'HealthChecktAddSurvey1685485625667';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "health_check" ADD "surveyToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "health_check" ADD CONSTRAINT "FK_d4857d8dd3ebe45144033eea923" FOREIGN KEY ("surveyToken") REFERENCES "survey"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "health_check" DROP CONSTRAINT "FK_d4857d8dd3ebe45144033eea923"`,
    );
    await queryRunner.query(
      `ALTER TABLE "health_check" DROP COLUMN "surveyToken"`,
    );
  }
}
