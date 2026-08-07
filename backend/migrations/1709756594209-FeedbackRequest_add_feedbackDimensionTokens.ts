import { MigrationInterface, QueryRunner } from 'typeorm';

export class FeedbackRequestAddFeedbackDimensionTokens1709756594209
  implements MigrationInterface
{
  name = 'FeedbackRequestAddFeedbackDimensionTokens1709756594209';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ADD "feedbackDimensionTokens" character varying array`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback_request" DROP COLUMN "feedbackDimensionTokens"`,
    );
  }
}
