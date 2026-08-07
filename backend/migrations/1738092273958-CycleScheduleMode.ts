import { MigrationInterface, QueryRunner } from 'typeorm';

export class CycleScheduleMode1738092273958 implements MigrationInterface {
  name = 'CycleScheduleMode1738092273958';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "scheduleMode" character varying NOT NULL DEFAULT 'SCHEDULED'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "scheduleMode"`,
    );
  }
}
