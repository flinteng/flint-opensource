import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionAddReflectionScheduleEventToken1700523682585
  implements MigrationInterface
{
  name = 'ReflectionAddReflectionScheduleEventToken1700523682585';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection" ADD "reflectionScheduleEventToken" character varying`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_5792b198d181cea2e40211ee85" ON "reflection" ("reflectionScheduleEventToken") `,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection" ADD CONSTRAINT "fk_reflection_reflectionScheduleEventToken" FOREIGN KEY ("reflectionScheduleEventToken") REFERENCES "reflection_schedule_event"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection" DROP CONSTRAINT "fk_reflection_reflectionScheduleEventToken"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_5792b198d181cea2e40211ee85"`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection" DROP COLUMN "reflectionScheduleEventToken"`,
    );
  }
}
