import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserAddNotificationSettings1687378813137
  implements MigrationInterface
{
  name = 'UserAddNotificationSettings1687378813137';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ADD "sendImpactCommentNotifications" boolean NOT NULL DEFAULT true`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" ADD "sendReportImpactCommentNotifications" boolean NOT NULL DEFAULT false`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN "sendReportImpactCommentNotifications"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN "sendImpactCommentNotifications"`,
    );
  }
}
