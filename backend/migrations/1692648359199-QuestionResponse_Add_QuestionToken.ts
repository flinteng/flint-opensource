import { MigrationInterface, QueryRunner } from 'typeorm';

export class QuestionResponseAddQuestionToken1692648359199
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question_response" ADD "questionToken" character varying NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question_response" DROP COLUMN "questionToken"`,
    );
  }
}
