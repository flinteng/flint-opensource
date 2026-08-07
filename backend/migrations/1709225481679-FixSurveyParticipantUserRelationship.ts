import { MigrationInterface, QueryRunner } from 'typeorm';

export class FixSurveyParticipantUserRelationship1709225481679
  implements MigrationInterface
{
  name = 'FixSurveyParticipantUserRelationship1709225481679';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey_participant" DROP CONSTRAINT "fk_survey_participant_userToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_participant" DROP CONSTRAINT "REL_aac4c04bec10f2bc42b64efd6d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_participant" ADD CONSTRAINT "fk_survey_participant_userToken" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey_participant" DROP CONSTRAINT "fk_survey_participant_userToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_participant" ADD CONSTRAINT "REL_aac4c04bec10f2bc42b64efd6d" UNIQUE ("userToken")`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_participant" ADD CONSTRAINT "fk_survey_participant_userToken" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
