import { MigrationInterface, QueryRunner } from 'typeorm';

export class HistoricalAlignmentIndicatorAddData1718828000285
  implements MigrationInterface
{
  name = 'HistoricalAlignmentIndicatorAddData1718828000285';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "historical_alignment_indicator" ADD "data" jsonb`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "historical_alignment_indicator" DROP COLUMN "data"`,
    );
  }
}
