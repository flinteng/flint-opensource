import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionScheduleEventAddDeletedDate1700590869818
  implements MigrationInterface
{
  name = 'ReflectionScheduleEventAddDeletedDate1700590869818';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection_schedule_event" ADD "deletedDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection_schedule_event" DROP COLUMN "deletedDate"`,
    );
  }
}
