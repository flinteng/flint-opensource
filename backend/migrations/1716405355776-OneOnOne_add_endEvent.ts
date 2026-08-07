import { MigrationInterface, QueryRunner } from 'typeorm';

export class OneOnOneAddEndEvent1716405355776 implements MigrationInterface {
  name = 'OneOnOneAddEndEvent1716405355776';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ADD "endEventToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ADD CONSTRAINT "UQ_9f56ee5e0f084bf0b74ebc15134" UNIQUE ("endEventToken")`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ADD CONSTRAINT "FK_9f56ee5e0f084bf0b74ebc15134" FOREIGN KEY ("endEventToken") REFERENCES "scheduled_event"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "one_on_one" DROP CONSTRAINT "FK_9f56ee5e0f084bf0b74ebc15134"`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" DROP CONSTRAINT "UQ_9f56ee5e0f084bf0b74ebc15134"`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" DROP COLUMN "endEventToken"`,
    );
  }
}
