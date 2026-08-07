import { MigrationInterface, QueryRunner } from 'typeorm';

export class QuestionResponseAddFeedbackTokenFk1693956858213
  implements MigrationInterface
{
  name = 'QuestionResponseAddFeedbackTokenFk1693956858213';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question_response" ADD CONSTRAINT "fk_question_response_feedbackToken" FOREIGN KEY ("feedbackToken") REFERENCES "feedback"("token") ON DELETE NO ACTION ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question_response" DROP CONSTRAINT "fk_question_response_feedbackToken"`,
    );
  }
}
