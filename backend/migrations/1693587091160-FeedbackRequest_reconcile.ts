import { MigrationInterface, QueryRunner } from 'typeorm';

export class FeedbackRequestReconcile1693587091160
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback_request" DROP CONSTRAINT "fk_feedback_request_organizationtoken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ADD CONSTRAINT "fk_feedback_request_organizationtoken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ALTER COLUMN "templateParameters" SET DEFAULT '{}'`,
    );
    await queryRunner.query(
      `UPDATE "feedback_request" SET "templateParameters" = '{}' WHERE "templateParameters" IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ALTER COLUMN "templateParameters" SET NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback_request" DROP CONSTRAINT "fk_feedback_request_organizationtoken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ALTER COLUMN "templateParameters" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ALTER COLUMN "templateParameters" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ADD CONSTRAINT "fk_feedback_request_organizationtoken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }
}
