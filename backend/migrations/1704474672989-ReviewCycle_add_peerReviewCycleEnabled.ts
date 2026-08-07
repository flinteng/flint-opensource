import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReviewCycleAddPeerReviewCycleEnabled1704474672989
  implements MigrationInterface
{
  name = 'ReviewCycleAddPeerReviewCycleEnabled1704474672989';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "peerReviewCycleEnabled" boolean NOT NULL DEFAULT true`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "peerReviewCycleEnabled"`,
    );
  }
}
