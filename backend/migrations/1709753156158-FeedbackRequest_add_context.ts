import { MigrationInterface, QueryRunner } from 'typeorm';

export class FeedbackRequestAddContext1709753156158
  implements MigrationInterface
{
  name = 'FeedbackRequestAddContext1709753156158';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ADD "context" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback_request" DROP COLUMN "context"`,
    );
  }
}
