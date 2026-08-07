import { MigrationInterface, QueryRunner } from 'typeorm';

export class FeedbackRequestTaskOnDeleteCascade1678893974274
  implements MigrationInterface
{
  name = 'FeedbackRequestTaskOnDeleteCascade1678893974274';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback_request" DROP CONSTRAINT "FK_f3e33fc54fdf136c667689d70b7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ADD CONSTRAINT "FK_f3e33fc54fdf136c667689d70b7" FOREIGN KEY ("taskToken") REFERENCES "task"("token") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback_request" DROP CONSTRAINT "FK_f3e33fc54fdf136c667689d70b7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ADD CONSTRAINT "FK_f3e33fc54fdf136c667689d70b7" FOREIGN KEY ("taskToken") REFERENCES "task"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
