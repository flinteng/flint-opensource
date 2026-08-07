import { MigrationInterface, QueryRunner } from 'typeorm';

export class SurveyCycleAddEndedDate1710768499648
  implements MigrationInterface
{
  name = 'SurveyCycleAddEndedDate1710768499648';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD "endedDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP COLUMN "endedDate"`,
    );
  }
}
