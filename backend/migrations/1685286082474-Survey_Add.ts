import { MigrationInterface, QueryRunner } from 'typeorm';

export class SurveyAdd1685286082474 implements MigrationInterface {
  name = 'SurveyAdd1685286082474';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "survey" ("token" character varying NOT NULL, "name" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_45cb8788ac7c1d10b7faefa361d" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "survey_questions_question" ("surveyToken" character varying NOT NULL, "questionToken" character varying NOT NULL, CONSTRAINT "PK_e89f1716777539d4db9ddf640f8" PRIMARY KEY ("surveyToken", "questionToken"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_232ac77b5cea243d6092185637" ON "survey_questions_question" ("surveyToken") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_4ad5143090e6c70b6a30994bc9" ON "survey_questions_question" ("questionToken") `,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_questions_question" ADD CONSTRAINT "FK_232ac77b5cea243d6092185637b" FOREIGN KEY ("surveyToken") REFERENCES "survey"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_questions_question" ADD CONSTRAINT "FK_4ad5143090e6c70b6a30994bc94" FOREIGN KEY ("questionToken") REFERENCES "question"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey_questions_question" DROP CONSTRAINT "FK_4ad5143090e6c70b6a30994bc94"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_questions_question" DROP CONSTRAINT "FK_232ac77b5cea243d6092185637b"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_4ad5143090e6c70b6a30994bc9"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_232ac77b5cea243d6092185637"`,
    );
    await queryRunner.query(`DROP TABLE "survey_questions_question"`);
    await queryRunner.query(`DROP TABLE "survey"`);
  }
}
