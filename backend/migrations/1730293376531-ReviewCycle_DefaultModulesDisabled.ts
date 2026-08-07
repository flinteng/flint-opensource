import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReviewCycleDefaultModulesDisabled1730293376531
  implements MigrationInterface
{
  name = 'ReviewCycleDefaultModulesDisabled1730293376531';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ALTER COLUMN "peerReviewCycleEnabled" SET DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ALTER COLUMN "selfReflectionCycleEnabled" SET DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ALTER COLUMN "managerReflectionCycleEnabled" SET DEFAULT false`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ALTER COLUMN "managerReflectionCycleEnabled" SET DEFAULT true`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ALTER COLUMN "selfReflectionCycleEnabled" SET DEFAULT true`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ALTER COLUMN "peerReviewCycleEnabled" SET DEFAULT true`,
    );
  }
}
