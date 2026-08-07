import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionScheduleEventRemoveSentDate1700516624781
  implements MigrationInterface
{
  name = 'ReflectionScheduleEventRemoveSentDate1700516624781';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection_schedule_event" DROP COLUMN "sentDate"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection_schedule_event" ADD "sentDate" TIMESTAMP`,
    );
  }
}
