import { MigrationInterface, QueryRunner } from 'typeorm';

export class QuestionResponseFixTypos1709314534690
  implements MigrationInterface
{
  name = 'QuestionResponseFixTypos1709314534690';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question_response" DROP CONSTRAINT "FK_8b22c9faf7d310db5ab50224a2d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_response" RENAME COLUMN "surveyParicipantToken" TO "surveyParticipantToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_response" ADD CONSTRAINT "FK_28597c7fcad6a5206b2ee8ba6c7" FOREIGN KEY ("surveyParticipantToken") REFERENCES "survey_participant"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question_response" DROP CONSTRAINT "FK_28597c7fcad6a5206b2ee8ba6c7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_response" RENAME COLUMN "surveyParticipantToken" TO "surveyParicipantToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_response" ADD CONSTRAINT "FK_8b22c9faf7d310db5ab50224a2d" FOREIGN KEY ("surveyParicipantToken") REFERENCES "survey_participant"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
