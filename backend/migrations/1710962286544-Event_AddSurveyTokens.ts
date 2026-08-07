import { MigrationInterface, QueryRunner } from 'typeorm';

export class EventAddSurveyTokens1710962286544 implements MigrationInterface {
  name = 'EventAddSurveyTokens1710962286544';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "event" ADD "surveyCycleToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "event" ADD "surveyParticipantToken" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "event" DROP COLUMN "surveyParticipantToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "event" DROP COLUMN "surveyCycleToken"`,
    );
  }
}
