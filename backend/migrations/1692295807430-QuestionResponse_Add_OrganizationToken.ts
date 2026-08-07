import { MigrationInterface, QueryRunner } from 'typeorm';

export class QuestionResponseAddOrganizationToken1692295807430
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question_response" ADD "organizationToken" character varying NOT NULL CONSTRAINT fk_question_response_organizationToken REFERENCES organization (token) ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question_response" DROP COLUMN "organizationToken"`,
    );
  }
}
