import { MigrationInterface, QueryRunner } from 'typeorm';

export class PeerReviewAddFeedbackRequestedDate1703011996634
  implements MigrationInterface
{
  name = 'PeerReviewAddFeedbackRequestedDate1703011996634';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "peer_review" ADD "feedbackRequestedDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "peer_review" DROP COLUMN "feedbackRequestedDate"`,
    );
  }
}
