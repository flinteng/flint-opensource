import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSurveysBack1706985343150 implements MigrationInterface {
  name = 'AddSurveysBack1706985343150';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "question" ("token" character varying NOT NULL, "type" character varying NOT NULL, "text" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "position" integer NOT NULL DEFAULT '0', CONSTRAINT "PK_ce1341600cd83e8555e1286ea1b" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "question_rating" ("token" character varying NOT NULL, "label" character varying NOT NULL, "value" integer NOT NULL, "questionToken" character varying, CONSTRAINT "PK_dbdc1fca8c0eadbfff49def1df4" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "survey" ("token" character varying NOT NULL, "name" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "organizationToken" character varying, CONSTRAINT "PK_45cb8788ac7c1d10b7faefa361d" PRIMARY KEY ("token"))`,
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
      `ALTER TABLE "question_rating" ADD CONSTRAINT "FK_811cace202414995e1280d12aba" FOREIGN KEY ("questionToken") REFERENCES "question"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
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
      `ALTER TABLE "question_rating" DROP CONSTRAINT "FK_811cace202414995e1280d12aba"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_4ad5143090e6c70b6a30994bc9"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_232ac77b5cea243d6092185637"`,
    );
    await queryRunner.query(`DROP TABLE "survey_questions_question"`);
    await queryRunner.query(`DROP TABLE "survey"`);
    await queryRunner.query(`DROP TABLE "question_rating"`);
    await queryRunner.query(`DROP TABLE "question"`);
  }
}
