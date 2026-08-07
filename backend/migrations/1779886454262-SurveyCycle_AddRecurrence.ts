import { MigrationInterface, QueryRunner } from 'typeorm';

export class SurveyCycleAddRecurrence1779886454262
  implements MigrationInterface
{
  name = 'SurveyCycleAddRecurrence1779886454262';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD "recurrence" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP COLUMN "recurrence"`,
    );
  }
}
