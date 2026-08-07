import { MigrationInterface, QueryRunner } from 'typeorm';

export class PeerReviewAddFeedbackReleasedDate1703275302376
  implements MigrationInterface
{
  name = 'PeerReviewAddFeedbackReleasedDate1703275302376';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "peer_review" ADD "feedbackReleasedDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "peer_review" DROP COLUMN "feedbackReleasedDate"`,
    );
  }
}
