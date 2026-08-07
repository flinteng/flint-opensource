import { MigrationInterface, QueryRunner } from 'typeorm';

export class FeedbackConfigAddSelfFeedback1707921385756
  implements MigrationInterface
{
  name = 'FeedbackConfigAddSelfFeedback1707921385756';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback_config" DROP COLUMN "managerFeedbackReminderDays"`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_config" DROP COLUMN "managerFeedbackReminderEnabled"`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_config" ADD "selfFeedbackEnabled" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_config" ADD "selfFeedbackTemplateToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_config" ADD CONSTRAINT "UQ_196e2da8a8a8e2919219ec87e21" UNIQUE ("organizationToken")`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_config" ADD CONSTRAINT "FK_196e2da8a8a8e2919219ec87e21" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback_config" DROP CONSTRAINT "FK_196e2da8a8a8e2919219ec87e21"`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_config" DROP CONSTRAINT "UQ_196e2da8a8a8e2919219ec87e21"`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_config" DROP COLUMN "selfFeedbackTemplateToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_config" DROP COLUMN "selfFeedbackEnabled"`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_config" ADD "managerFeedbackReminderEnabled" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_config" ADD "managerFeedbackReminderDays" integer NOT NULL DEFAULT '90'`,
    );
  }
}
