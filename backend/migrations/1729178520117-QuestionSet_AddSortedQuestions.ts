import { MigrationInterface, QueryRunner } from 'typeorm';

export class QuestionSetAddSortedQuestions1729178520117
  implements MigrationInterface
{
  name = 'QuestionSetAddSortedQuestions1729178520117';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question_set" ADD "sortedQuestions" character varying array NOT NULL DEFAULT '{}'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question_set" DROP COLUMN "sortedQuestions"`,
    );
  }
}
