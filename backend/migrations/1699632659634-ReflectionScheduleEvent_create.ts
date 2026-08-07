import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionScheduleEventCreate1699632659634
  implements MigrationInterface
{
  name = 'ReflectionScheduleEventCreate1699632659634';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "reflection_schedule_event" ("token" character varying NOT NULL, "organizationToken" character varying NOT NULL, "title" character varying NOT NULL, "startDate" TIMESTAMP NOT NULL, "endDate" TIMESTAMP NOT NULL, "dueDate" TIMESTAMP NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "configurationToken" character varying, CONSTRAINT "PK_1e27258942f274fc22cc86e188a" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection_schedule_event" ADD CONSTRAINT "fk_reflection_schedule_event_organizationToken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection_schedule_event" ADD CONSTRAINT "fk_reflection_schedule_event_reflection_configuration" FOREIGN KEY ("configurationToken") REFERENCES "reflection_configuration"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection_schedule_event" DROP CONSTRAINT "fk_reflection_schedule_event_reflection_configuration"`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection_schedule_event" DROP CONSTRAINT "fk_reflection_schedule_event_organizationToken"`,
    );
    await queryRunner.query(`DROP TABLE "reflection_schedule_event"`);
  }
}
