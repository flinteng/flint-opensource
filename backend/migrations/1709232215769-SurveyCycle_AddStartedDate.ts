import { MigrationInterface, QueryRunner } from 'typeorm';

export class SurveyCycleAddStartedDate1709232215769
  implements MigrationInterface
{
  name = 'SurveyCycleAddStartedDate1709232215769';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD "startedDate" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" ADD "surveyCycleToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" ADD CONSTRAINT "FK_a4562cd1ae9e7e05c974006c0c8" FOREIGN KEY ("surveyCycleToken") REFERENCES "survey_cycle"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "task" DROP CONSTRAINT "FK_a4562cd1ae9e7e05c974006c0c8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" DROP COLUMN "surveyCycleToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP COLUMN "startedDate"`,
    );
  }
}
