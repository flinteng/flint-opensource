import { MigrationInterface, QueryRunner } from 'typeorm';

export class QuestionAdd1685201254012 implements MigrationInterface {
  name = 'QuestionAdd1685201254012';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "question" ("token" character varying NOT NULL, "type" character varying NOT NULL, "text" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_ce1341600cd83e8555e1286ea1b" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "question_rating" ("token" character varying NOT NULL, "label" character varying NOT NULL, "value" integer NOT NULL, "questionToken" character varying, CONSTRAINT "PK_dbdc1fca8c0eadbfff49def1df4" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_rating" ADD CONSTRAINT "FK_811cace202414995e1280d12aba" FOREIGN KEY ("questionToken") REFERENCES "question"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question_rating" DROP CONSTRAINT "FK_811cace202414995e1280d12aba"`,
    );
    await queryRunner.query(`DROP TABLE "question_rating"`);
    await queryRunner.query(`DROP TABLE "question"`);
  }
}
