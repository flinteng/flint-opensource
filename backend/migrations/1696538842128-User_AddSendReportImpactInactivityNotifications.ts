import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserAddSendReportImpactInactivityNotifications1696538842128
  implements MigrationInterface
{
  name = 'UserAddSendReportImpactInactivityNotifications1696538842128';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "scheduledNotificationsEnabled"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" ADD "sendReportImpactInactivityNotifications" boolean NOT NULL DEFAULT true`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN "sendReportImpactInactivityNotifications"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization" ADD "scheduledNotificationsEnabled" boolean NOT NULL DEFAULT false`,
    );
  }
}
