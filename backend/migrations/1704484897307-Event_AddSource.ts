import { MigrationInterface, QueryRunner } from 'typeorm';

export class EventAddSource1704484897307 implements MigrationInterface {
  name = 'EventAddSource1704484897307';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "event" ADD "reviewCycleToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "event" ADD "source" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "event" DROP COLUMN "source"`);
    await queryRunner.query(
      `ALTER TABLE "event" DROP COLUMN "reviewCycleToken"`,
    );
  }
}
