import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReviewCycleAddNotificationHour1721682955847
  implements MigrationInterface
{
  name = 'ReviewCycleAddNotificationHour1721682955847';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "notificationHour" integer`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "notificationHour"`,
    );
  }
}
