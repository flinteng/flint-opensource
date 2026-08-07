import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddScheduledEvent1710528653547 implements MigrationInterface {
  name = 'AddScheduledEvent1710528653547';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "scheduled_event" ("token" character varying NOT NULL, "organizationToken" character varying NOT NULL, "manual" boolean NOT NULL, "date" character varying NOT NULL, "hour" integer, "timezone" character varying, "type" character varying, "jobPayload" character varying, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_674a91cfe5bd3d4eb077e18a8f1" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP COLUMN "endTimezone"`,
    );
    await queryRunner.query(`ALTER TABLE "survey_cycle" DROP COLUMN "endDate"`);
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP COLUMN "startHour"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP COLUMN "startTimezone"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP COLUMN "startDate"`,
    );
    await queryRunner.query(`ALTER TABLE "survey_cycle" DROP COLUMN "endHour"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "survey_cycle" ADD "endHour" integer`);
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD "startDate" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD "startTimezone" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD "startHour" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD "endDate" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD "endTimezone" character varying`,
    );
    await queryRunner.query(`DROP TABLE "scheduled_event"`);
  }
}
