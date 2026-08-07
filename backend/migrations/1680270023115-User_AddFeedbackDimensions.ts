import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserAddFeedbackDimensions1680270023115
  implements MigrationInterface
{
  name = 'UserAddFeedbackDimensions1680270023115';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ADD "feedbackDimensions" character varying array NOT NULL DEFAULT '{COMMUNICATION,COLLABORATION,OPENNESS,PROBLEM_SOLVING,IMPACT,PLANNING,PRODUCTIVITY,OWNERSHIP}'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN "feedbackDimensions"`,
    );
  }
}
