import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReviewCycleAddManagerReflectionCycleEnabled1712260434024
  implements MigrationInterface
{
  name = 'ReviewCycleAddManagerReflectionCycleEnabled1712260434024';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "managerReflectionCycleEnabled" boolean NOT NULL DEFAULT true`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "managerReflectionCycleEnabled"`,
    );
  }
}
