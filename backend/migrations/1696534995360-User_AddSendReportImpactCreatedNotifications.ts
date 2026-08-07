import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserAddSendReportImpactCreatedNotifications1696534995360
  implements MigrationInterface
{
  name = 'UserAddSendReportImpactCreatedNotifications1696534995360';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ADD "sendReportImpactCreatedNotifications" boolean NOT NULL DEFAULT true`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN "sendReportImpactCreatedNotifications"`,
    );
  }
}
