import { MigrationInterface, QueryRunner } from 'typeorm';

export class FeedbackRequestAddDeletedDate1704754698520
  implements MigrationInterface
{
  name = 'FeedbackRequestAddDeletedDate1704754698520';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ADD "deletedDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback_request" DROP COLUMN "deletedDate"`,
    );
  }
}
