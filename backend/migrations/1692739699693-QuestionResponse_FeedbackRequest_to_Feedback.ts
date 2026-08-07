import { MigrationInterface, QueryRunner } from 'typeorm';

export class QuestionResponseFeedbackRequestToFeedback1692739699693
  implements MigrationInterface
{
  name = 'QuestionResponseFeedbackRequestToFeedback1692739699693';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // this migration assumes `question_response` is empty.
    await queryRunner.query(
      `ALTER TABLE "question_response" DROP COLUMN "feedbackRequestToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_response" ADD "feedbackToken" character varying NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // not safely reversible.
  }
}
