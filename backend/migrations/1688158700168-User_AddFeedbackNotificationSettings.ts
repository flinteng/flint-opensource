import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserAddFeedbackNotificationSettings1688158700168
  implements MigrationInterface
{
  name = 'UserAddFeedbackNotificationSettings1688158700168';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ADD "sendImpactFeedbackNotifications" boolean NOT NULL DEFAULT true`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" ADD "sendReportImpactFeedbackNotifications" boolean NOT NULL DEFAULT false`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN "sendReportImpactFeedbackNotifications"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN "sendImpactFeedbackNotifications"`,
    );
  }
}
