import { MigrationInterface, QueryRunner } from 'typeorm';

export class AlignmentIndicatorManagerTokenNullable1719436967732
  implements MigrationInterface
{
  name = 'AlignmentIndicatorManagerTokenNullable1719436967732';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "historical_alignment_indicator" ALTER COLUMN "managerToken" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "alignment_indicator" ALTER COLUMN "managerToken" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "alignment_indicator" ALTER COLUMN "managerToken" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "historical_alignment_indicator" ALTER COLUMN "managerToken" SET NOT NULL`,
    );
  }
}
