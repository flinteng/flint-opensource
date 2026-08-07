import { MigrationInterface, QueryRunner } from 'typeorm';

export class ScheduledEventAddProcessedDate1710692531597
  implements MigrationInterface
{
  name = 'ScheduledEventAddProcessedDate1710692531597';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "scheduled_event" ADD "processedDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "scheduled_event" DROP COLUMN "processedDate"`,
    );
  }
}
