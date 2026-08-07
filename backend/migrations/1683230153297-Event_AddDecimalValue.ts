import { MigrationInterface, QueryRunner } from 'typeorm';

export class EventAddDecimalValue1683230153297 implements MigrationInterface {
  name = 'EventAddDecimalValue1683230153297';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "event" ADD "decimalValue" numeric(10,2)`,
    );
    await queryRunner.query(
      `ALTER TABLE "event" ADD "decimalValueType" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "event" DROP COLUMN "decimalValueType"`,
    );
    await queryRunner.query(`ALTER TABLE "event" DROP COLUMN "decimalValue"`);
  }
}
