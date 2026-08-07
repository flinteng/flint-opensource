import { MigrationInterface, QueryRunner } from 'typeorm';

export class ImpactNullableDescription1702658480427
  implements MigrationInterface
{
  name = 'ImpactNullableDescription1702658480427';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "impact" ALTER COLUMN "description" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "impact" ALTER COLUMN "description" SET NOT NULL`,
    );
  }
}
