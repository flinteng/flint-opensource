import { MigrationInterface, QueryRunner } from 'typeorm';

export class QuestionResponseAddRating1705155596114
  implements MigrationInterface
{
  name = 'QuestionResponseAddRating1705155596114';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question_response" ADD "rating" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback" ADD "templateToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback" ADD "isDraft" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_response" ALTER COLUMN "text" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question_response" ALTER COLUMN "text" SET NOT NULL`,
    );
    await queryRunner.query(`ALTER TABLE "feedback" DROP COLUMN "isDraft"`);
    await queryRunner.query(
      `ALTER TABLE "feedback" DROP COLUMN "templateToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_response" DROP COLUMN "rating"`,
    );
  }
}
