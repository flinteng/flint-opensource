import { MigrationInterface, QueryRunner } from 'typeorm';

export class FeedbackRequestAddTypeQuestionToken1677613464860
  implements MigrationInterface
{
  name = 'FeedbackRequestAddTypeQuestionToken1677613464860';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ADD "type" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ADD "questionToken" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback_request" DROP COLUMN "questionToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" DROP COLUMN "type"`,
    );
  }
}
