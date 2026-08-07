import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReviewCycleAddManagerReviewProductName1707243981662
  implements MigrationInterface
{
  name = 'ReviewCycleAddManagerReviewProductName1707243981662';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "managerReviewProductName" character varying NOT NULL DEFAULT 'REVIEW'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "managerReviewProductName"`,
    );
  }
}
