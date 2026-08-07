import { MigrationInterface, QueryRunner } from 'typeorm';

export class QuestionResponseAllowNullQuestionToken1693946099947
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question_response" ALTER COLUMN "questionToken" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question_response" ALTER COLUMN "questionToken" SET NOT NULL`,
    );
  }
}
