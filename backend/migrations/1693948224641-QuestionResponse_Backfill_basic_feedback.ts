import { MigrationInterface, QueryRunner } from 'typeorm';

export class QuestionResponseBackfillBasicFeedback1693948224641
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`insert into question_response (token, "organizationToken", "questionToken", "feedbackToken", "text", "createdDate", "updatedDate", "deletedDate")
        select CONCAT('qr_', substr(md5("token"), 0, 9)) as "token", "feedback"."organizationToken", NULL as questionToken, token as feedbackToken, "text", "createdDate", "updatedDate", "deletedDate"
        from feedback where type='FEEDBACK' and "questionToken" is null;`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // cannot be reversed safely.
  }
}
