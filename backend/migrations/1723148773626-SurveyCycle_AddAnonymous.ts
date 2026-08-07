import { MigrationInterface, QueryRunner } from 'typeorm';

export class SurveyCycleAddAnonymous1723148773626
  implements MigrationInterface
{
  name = 'SurveyCycleAddAnonymous1723148773626';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD "anonymous" boolean NOT NULL DEFAULT false`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP COLUMN "anonymous"`,
    );
  }
}
