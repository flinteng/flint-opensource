import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddQuestionSet1729169756859 implements MigrationInterface {
  name = 'AddQuestionSet1729169756859';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "question_set" ("token" character varying NOT NULL, "organizationToken" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_e6f5951ee57e18112556616748b" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "question" ADD "questionSetToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "question" ADD CONSTRAINT "FK_5cbb46fb4a04c3b16ab9dcdb494" FOREIGN KEY ("questionSetToken") REFERENCES "question_set"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question" DROP CONSTRAINT "FK_5cbb46fb4a04c3b16ab9dcdb494"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question" DROP COLUMN "questionSetToken"`,
    );
    await queryRunner.query(`DROP TABLE "question_set"`);
  }
}
