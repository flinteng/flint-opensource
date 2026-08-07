import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReviewCycleAddSelfReflectionQuestionSetTokenAddManagerReflectionQuestionSetToken1705007905313
  implements MigrationInterface
{
  name =
    'ReviewCycleAddSelfReflectionQuestionSetTokenAddManagerReflectionQuestionSetToken1705007905313';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "selfReflectionQuestionSetToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "managerReflectionQuestionSetToken" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "managerReflectionQuestionSetToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "selfReflectionQuestionSetToken"`,
    );
  }
}
