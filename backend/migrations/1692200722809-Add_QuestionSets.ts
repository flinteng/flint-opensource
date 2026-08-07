import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddQuestionSets1692200722809 implements MigrationInterface {
  name = 'AddQuestionSets1692200722809';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "question_response" ("token" character varying NOT NULL, "text" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, "feedbackRequestToken" character varying, CONSTRAINT "PK_dce8f0f2500777ef1acd1e5bf89" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ADD "questionSetToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ADD "templateParameters" jsonb NULL DEFAULT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question_response" DROP CONSTRAINT "FK_e097c8923b8fa418362a234b347"`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" DROP COLUMN "questionSetToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" DROP COLUMN "templateParameters"`,
    );
    await queryRunner.query(`DROP TABLE "question_response"`);
  }
}
