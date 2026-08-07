import { MigrationInterface, QueryRunner } from 'typeorm';

export class QuestionResponseAddVisibility1694443435320
  implements MigrationInterface
{
  name = 'QuestionResponseAddVisibility1694443435320';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question_response" ADD "visibility" character varying NOT NULL DEFAULT 'MANAGER_ONLY'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question_response" DROP COLUMN "visibility"`,
    );
  }
}
