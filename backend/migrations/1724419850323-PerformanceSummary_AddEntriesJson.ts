import { MigrationInterface, QueryRunner } from 'typeorm';

export class PerformanceSummaryAddEntriesJson1724419850323
  implements MigrationInterface
{
  name = 'PerformanceSummaryAddEntriesJson1724419850323';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "performance_summary" ADD "entriesJson" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "performance_summary" DROP COLUMN "entriesJson"`,
    );
  }
}
