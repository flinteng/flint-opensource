import { MigrationInterface, QueryRunner } from 'typeorm';

export class FeedbackRequestRequireOrganizationToken1695675593128
  implements MigrationInterface
{
  name = 'FeedbackRequestRequireOrganizationToken1695675593128';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback_request" DROP CONSTRAINT "fk_feedback_request_organizationtoken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ALTER COLUMN "organizationToken" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ADD CONSTRAINT "fk_feedback_request_organizationtoken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback_request" DROP CONSTRAINT "fk_feedback_request_organizationtoken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ALTER COLUMN "organizationToken" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ADD CONSTRAINT "fk_feedback_request_organizationtoken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE CASCADE`,
    );
  }
}
