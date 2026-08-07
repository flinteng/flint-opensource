import { MigrationInterface, QueryRunner } from 'typeorm';

export class EventAddNotificationToken1694105101520
  implements MigrationInterface
{
  name = 'EventAddNotificationToken1694105101520';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "event" ADD "notificationToken" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "event" DROP COLUMN "notificationToken"`,
    );
  }
}
