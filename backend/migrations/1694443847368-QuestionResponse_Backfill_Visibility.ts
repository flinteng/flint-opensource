import { MigrationInterface, QueryRunner } from 'typeorm';

export class QuestionResponseBackfillVisibility1694443847368
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    queryRunner.query(`update "question_response" qr
                set "visibility" = f."visibility" 
                from "feedback" f
                where qr."feedbackToken" = f."token"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // cannot be safely undone.
  }
}
