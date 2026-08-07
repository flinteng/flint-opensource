import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveUnused1728572175779 implements MigrationInterface {
  name = 'RemoveUnused1728572175779';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN "onboardingCompletedDate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" DROP COLUMN "feedbackDimensionTokens"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ADD "feedbackDimensionTokens" character varying array`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" ADD "onboardingCompletedDate" TIMESTAMP`,
    );
  }
}
