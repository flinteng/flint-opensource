import { MigrationInterface, QueryRunner } from 'typeorm';

export class FeedbackRequestTaskRelationship1677619408476
  implements MigrationInterface
{
  name = 'FeedbackRequestTaskRelationship1677619408476';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "task" ADD "type" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ADD "questionPosition" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ADD "taskToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ALTER COLUMN "type" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ADD CONSTRAINT "FK_f3e33fc54fdf136c667689d70b7" FOREIGN KEY ("taskToken") REFERENCES "task"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback_request" DROP CONSTRAINT "FK_f3e33fc54fdf136c667689d70b7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ALTER COLUMN "type" SET DEFAULT 'FEEDBACK'`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" DROP COLUMN "taskToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" DROP COLUMN "questionPosition"`,
    );
    await queryRunner.query(`ALTER TABLE "task" DROP COLUMN "type"`);
  }
}
