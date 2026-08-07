import { MigrationInterface, QueryRunner } from 'typeorm';

export class FeedbackRequestTaskRelationship21677620951065
  implements MigrationInterface
{
  name = 'FeedbackRequestTaskRelationship21677620951065';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "task" ALTER COLUMN "type" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" ALTER COLUMN "type" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ALTER COLUMN "requesterToken" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ALTER COLUMN "requesterToken" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" ALTER COLUMN "type" SET DEFAULT 'SURVEY'`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" ALTER COLUMN "type" DROP NOT NULL`,
    );
  }
}
