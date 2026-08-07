import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReviewCycleAddSelfReflectionCycleEnabled1704993264008
  implements MigrationInterface
{
  name = 'ReviewCycleAddSelfReflectionCycleEnabled1704993264008';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "selfReflectionCycleEnabled" boolean NOT NULL DEFAULT true`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "selfReflectionCycleEnabled"`,
    );
  }
}
