import { MigrationInterface, QueryRunner } from 'typeorm';

export class QuestionCounterpartQuestionToken1750278634185
  implements MigrationInterface
{
  name = 'QuestionCounterpartQuestionToken1750278634185';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question" ADD "counterpartQuestionToken" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question" DROP COLUMN "counterpartQuestionToken"`,
    );
  }
}
