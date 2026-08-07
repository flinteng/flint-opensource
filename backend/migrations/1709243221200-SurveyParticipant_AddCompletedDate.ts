import { MigrationInterface, QueryRunner } from 'typeorm';

export class SurveyParticipantAddCompletedDate1709243221200
  implements MigrationInterface
{
  name = 'SurveyParticipantAddCompletedDate1709243221200';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question_response" ADD "surveyParicipantToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_participant" ADD "submittedDate" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_response" DROP CONSTRAINT "fk_question_response_feedbackToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_response" ALTER COLUMN "feedbackToken" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_response" ALTER COLUMN "visibility" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_participant" DROP CONSTRAINT "fk_survey_participant_cycleToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_participant" ALTER COLUMN "cycleToken" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_response" ADD CONSTRAINT "fk_question_response_feedbackToken" FOREIGN KEY ("feedbackToken") REFERENCES "feedback"("token") ON DELETE NO ACTION ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_response" ADD CONSTRAINT "FK_8b22c9faf7d310db5ab50224a2d" FOREIGN KEY ("surveyParicipantToken") REFERENCES "survey_participant"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_participant" ADD CONSTRAINT "fk_survey_participant_cycleToken" FOREIGN KEY ("cycleToken") REFERENCES "survey_cycle"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey_participant" DROP CONSTRAINT "fk_survey_participant_cycleToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_response" DROP CONSTRAINT "FK_8b22c9faf7d310db5ab50224a2d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_response" DROP CONSTRAINT "fk_question_response_feedbackToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_participant" ALTER COLUMN "cycleToken" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_participant" ADD CONSTRAINT "fk_survey_participant_cycleToken" FOREIGN KEY ("cycleToken") REFERENCES "survey_cycle"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_response" ALTER COLUMN "visibility" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_response" ALTER COLUMN "feedbackToken" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_response" ADD CONSTRAINT "fk_question_response_feedbackToken" FOREIGN KEY ("feedbackToken") REFERENCES "feedback"("token") ON DELETE NO ACTION ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_participant" DROP COLUMN "submittedDate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_response" DROP COLUMN "surveyParicipantToken"`,
    );
  }
}
