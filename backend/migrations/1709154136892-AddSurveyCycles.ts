import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSurveyCycles1709154136892 implements MigrationInterface {
  name = 'AddSurveyCycles1709154136892';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "survey_participant" ("token" character varying NOT NULL, "organizationToken" character varying NOT NULL, "userToken" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, "cycleToken" character varying, CONSTRAINT "REL_aac4c04bec10f2bc42b64efd6d" UNIQUE ("userToken"), CONSTRAINT "PK_4b235635e7e733ccf775012b57b" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "survey_cycle" ("token" character varying NOT NULL, "organizationToken" character varying NOT NULL, "name" character varying NOT NULL, "surveyToken" character varying NOT NULL, "startDate" TIMESTAMP NOT NULL, "endDate" TIMESTAMP NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, CONSTRAINT "PK_3b0461303071c3200e97a4b8d98" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_participant" ADD CONSTRAINT "fk_survey_participant_organizationToken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_participant" ADD CONSTRAINT "fk_survey_participant_cycleToken" FOREIGN KEY ("cycleToken") REFERENCES "survey_cycle"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_participant" ADD CONSTRAINT "fk_survey_participant_userToken" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD CONSTRAINT "fk_survey_cycle_organizationToken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD CONSTRAINT "fk_survey_cycle_surveyToken" FOREIGN KEY ("surveyToken") REFERENCES "survey"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP CONSTRAINT "fk_survey_cycle_surveyToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP CONSTRAINT "fk_survey_cycle_organizationToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_participant" DROP CONSTRAINT "fk_survey_participant_userToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_participant" DROP CONSTRAINT "fk_survey_participant_cycleToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_participant" DROP CONSTRAINT "fk_survey_participant_organizationToken"`,
    );
    await queryRunner.query(`DROP TABLE "survey_cycle"`);
    await queryRunner.query(`DROP TABLE "survey_participant"`);
  }
}
