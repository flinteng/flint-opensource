import { MigrationInterface, QueryRunner } from 'typeorm';

export class AlignmentIndicatorAddData1718827965511
  implements MigrationInterface
{
  name = 'AlignmentIndicatorAddData1718827965511';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "alignment_indicator" ADD "data" jsonb`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "alignment_indicator" DROP COLUMN "data"`,
    );
  }
}
