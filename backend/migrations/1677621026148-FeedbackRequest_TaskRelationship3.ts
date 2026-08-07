import { MigrationInterface, QueryRunner } from 'typeorm';

export class FeedbackRequestTaskRelationship31677621026148
  implements MigrationInterface
{
  name = 'FeedbackRequestTaskRelationship31677621026148';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ALTER COLUMN "text" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ALTER COLUMN "text" SET NOT NULL`,
    );
  }
}
