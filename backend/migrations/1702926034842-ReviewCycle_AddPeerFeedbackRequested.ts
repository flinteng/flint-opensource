import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReviewCycleAddPeerFeedbackRequested1702926034842
  implements MigrationInterface
{
  name = 'ReviewCycleAddPeerFeedbackRequested1702926034842';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "peerReviewFeedbackRequested" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "peerReviewFeedbackRequested"`,
    );
  }
}
