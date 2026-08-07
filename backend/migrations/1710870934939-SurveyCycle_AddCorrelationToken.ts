import { MigrationInterface, QueryRunner } from 'typeorm';

export class SurveyCycleAddCorrelationToken1710870934939
  implements MigrationInterface
{
  name = 'SurveyCycleAddCorrelationToken1710870934939';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question" ADD "correlationToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD "correlationToken" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP COLUMN "correlationToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question" DROP COLUMN "correlationToken"`,
    );
  }
}
