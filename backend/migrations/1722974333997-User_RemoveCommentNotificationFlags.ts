import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserRemoveCommentNotificationFlags1722974333997
  implements MigrationInterface
{
  name = 'UserRemoveCommentNotificationFlags1722974333997';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN "sendReportImpactCommentNotifications"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN "sendImpactCommentNotifications"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ADD "sendImpactCommentNotifications" boolean NOT NULL DEFAULT true`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" ADD "sendReportImpactCommentNotifications" boolean NOT NULL DEFAULT false`,
    );
  }
}
