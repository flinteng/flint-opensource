import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSendCreateImpactReminderNotifications1690826715184
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ADD "sendCreateImpactReminderNotifications" boolean NOT NULL DEFAULT true`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN "sendCreateImpactReminderNotifications"`,
    );
  }
}
