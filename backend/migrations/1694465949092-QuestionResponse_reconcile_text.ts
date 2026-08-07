import { MigrationInterface, QueryRunner } from 'typeorm';

export class QuestionResponseReconcileText1694465949092
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`update question_response qr
        set "text" = f."text"
        from "feedback" f
        where qr."feedbackToken" = f."token" 
        and qr."text" != f."text"
        and f."text" is not null 
        and f."type" = 'FEEDBACK';`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // cannot be safely reverted.
  }
}
