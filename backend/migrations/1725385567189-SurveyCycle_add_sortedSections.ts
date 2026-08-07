import { MigrationInterface, QueryRunner } from 'typeorm';

export class SurveyCycleAddSortedSections1725385567189
  implements MigrationInterface
{
  name = 'SurveyCycleAddSortedSections1725385567189';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD "sortedSections" character varying array NOT NULL DEFAULT '{}'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP COLUMN "sortedSections"`,
    );
  }
}
