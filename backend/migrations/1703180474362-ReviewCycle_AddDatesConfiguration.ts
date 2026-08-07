import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReviewCycleAddDatesConfiguration1703180474362
  implements MigrationInterface
{
  name = 'ReviewCycleAddDatesConfiguration1703180474362';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "peerSelectionStartDate" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "peerSelectionEndDate" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "peerApprovalStartDate" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "peerApprovalEndDate" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "peerFeedbackStartDate" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "peerFeedbackEndDate" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "selfReviewStartDate" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "selfReviewEndDate" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "managerReviewStartDate" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "managerReviewEndDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "managerReviewEndDate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "managerReviewStartDate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "selfReviewEndDate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "selfReviewStartDate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "peerFeedbackEndDate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "peerFeedbackStartDate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "peerApprovalEndDate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "peerApprovalStartDate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "peerSelectionEndDate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "peerSelectionStartDate"`,
    );
  }
}
