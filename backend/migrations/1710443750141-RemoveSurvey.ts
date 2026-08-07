import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveSurvey1710443750141 implements MigrationInterface {
  name = 'RemoveSurvey1710443750141';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP CONSTRAINT "fk_survey_cycle_surveyToken"`,
    );
    await queryRunner.query(
      `CREATE TABLE "survey_cycle_questions_question" ("surveyCycleToken" character varying NOT NULL, "questionToken" character varying NOT NULL, CONSTRAINT "PK_8bf3b08e4e8f8c3d233c8fd8d50" PRIMARY KEY ("surveyCycleToken", "questionToken"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_106e46e1cccb9ca1bfb4af2035" ON "survey_cycle_questions_question" ("surveyCycleToken") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fae112cf50e4dcbaf5b3dc8151" ON "survey_cycle_questions_question" ("questionToken") `,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP COLUMN "surveyToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question" ADD "organizationToken" character varying NOT NULL DEFAULT 'o_default'`,
    );
    await queryRunner.query(
      `ALTER TABLE "question" ADD "deletedDate" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle_questions_question" ADD CONSTRAINT "FK_106e46e1cccb9ca1bfb4af20352" FOREIGN KEY ("surveyCycleToken") REFERENCES "survey_cycle"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle_questions_question" ADD CONSTRAINT "FK_fae112cf50e4dcbaf5b3dc81514" FOREIGN KEY ("questionToken") REFERENCES "question"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey_cycle_questions_question" DROP CONSTRAINT "FK_fae112cf50e4dcbaf5b3dc81514"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle_questions_question" DROP CONSTRAINT "FK_106e46e1cccb9ca1bfb4af20352"`,
    );
    await queryRunner.query(`ALTER TABLE "question" DROP COLUMN "deletedDate"`);
    await queryRunner.query(
      `ALTER TABLE "question" DROP COLUMN "organizationToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD "surveyToken" character varying NOT NULL`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_fae112cf50e4dcbaf5b3dc8151"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_106e46e1cccb9ca1bfb4af2035"`,
    );
    await queryRunner.query(`DROP TABLE "survey_cycle_questions_question"`);
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD CONSTRAINT "fk_survey_cycle_surveyToken" FOREIGN KEY ("surveyToken") REFERENCES "survey"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
