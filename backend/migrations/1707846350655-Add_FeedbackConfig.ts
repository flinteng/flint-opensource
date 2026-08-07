import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddFeedbackConfig1707846350655 implements MigrationInterface {
  name = 'AddFeedbackConfig1707846350655';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "feedback_config" ("organizationToken" character varying NOT NULL, "managerFeedbackEnabled" boolean NOT NULL DEFAULT false, "managerFeedbackReminderEnabled" boolean NOT NULL DEFAULT false, "managerFeedbackReminderDays" integer NOT NULL DEFAULT '90', "managerFeedbackTemplateToken" character varying, CONSTRAINT "PK_196e2da8a8a8e2919219ec87e21" PRIMARY KEY ("organizationToken"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "feedback_config"`);
  }
}
