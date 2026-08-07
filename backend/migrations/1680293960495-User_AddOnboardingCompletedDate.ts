import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserAddOnboardingCompletedDate1680293960495
  implements MigrationInterface
{
  name = 'UserAddOnboardingCompletedDate1680293960495';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ADD "onboardingCompletedDate" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" ALTER COLUMN "feedbackDimensions" SET DEFAULT '{COLLABORATION,COMMUNICATION,IMPACT,OPENNESS,OWNERSHIP,PLANNING,PROBLEM_SOLVING,PRODUCTIVITY}'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ALTER COLUMN "feedbackDimensions" SET DEFAULT '{COMMUNICATION,COLLABORATION,OPENNESS,PROBLEM_SOLVING,IMPACT,PLANNING,PRODUCTIVITY,OWNERSHIP}'`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN "onboardingCompletedDate"`,
    );
  }
}
