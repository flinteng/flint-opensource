import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveOldSurveyCycles1710603265341 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    queryRunner.query(`DELETE FROM "task" WHERE type = 'SURVEY'`);
    queryRunner.query(
      `DELETE FROM "question_response" WHERE "surveyParticipantToken" is not null`,
    );
    queryRunner.query(`DELETE FROM "survey_cycle_questions_question"`);
    queryRunner.query(`DELETE FROM "survey_participant"`);
    queryRunner.query(`DELETE FROM "survey_cycle"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Cannot be undone
  }
}
