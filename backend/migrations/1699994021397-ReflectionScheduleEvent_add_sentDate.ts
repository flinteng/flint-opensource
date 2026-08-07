import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionScheduleEventAddSentDate1699994021397
  implements MigrationInterface
{
  name = 'ReflectionScheduleEventAddSentDate1699994021397';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection_schedule_event" ADD "sentDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection_schedule_event" DROP COLUMN "sentDate"`,
    );
  }
}
