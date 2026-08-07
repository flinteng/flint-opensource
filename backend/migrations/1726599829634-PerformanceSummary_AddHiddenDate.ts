import { MigrationInterface, QueryRunner } from 'typeorm';

export class PerformanceSummaryAddHiddenDate1726599829634
  implements MigrationInterface
{
  name = 'PerformanceSummaryAddHiddenDate1726599829634';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "performance_summary" ADD "hiddenDate" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "performance_summary" ADD "hiddenBy" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "performance_summary" DROP COLUMN "hiddenBy"`,
    );
    await queryRunner.query(
      `ALTER TABLE "performance_summary" DROP COLUMN "hiddenDate"`,
    );
  }
}
