import { MigrationInterface, QueryRunner } from 'typeorm';

export class OneOnOneAddReminderEvent1715874646002
  implements MigrationInterface
{
  name = 'OneOnOneAddReminderEvent1715874646002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ADD "reminderEventToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ADD CONSTRAINT "UQ_f221e4aef3565c4e3d297ccb6c5" UNIQUE ("reminderEventToken")`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ADD CONSTRAINT "FK_f221e4aef3565c4e3d297ccb6c5" FOREIGN KEY ("reminderEventToken") REFERENCES "scheduled_event"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "one_on_one" DROP CONSTRAINT "FK_f221e4aef3565c4e3d297ccb6c5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" DROP CONSTRAINT "UQ_f221e4aef3565c4e3d297ccb6c5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" DROP COLUMN "reminderEventToken"`,
    );
  }
}
