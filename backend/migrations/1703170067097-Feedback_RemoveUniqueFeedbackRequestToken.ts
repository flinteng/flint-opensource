import { MigrationInterface, QueryRunner } from 'typeorm';

export class FeedbackRemoveUniqueFeedbackRequestToken1703170067097
  implements MigrationInterface
{
  name = 'FeedbackRemoveUniqueFeedbackRequestToken1703170067097';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback" DROP CONSTRAINT "FK_2d565845356ba6212b41318c9d8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback" DROP CONSTRAINT "UQ_2d565845356ba6212b41318c9d8"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback" ADD CONSTRAINT "UQ_2d565845356ba6212b41318c9d8" UNIQUE ("feedbackRequestToken")`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback" ADD CONSTRAINT "FK_2d565845356ba6212b41318c9d8" FOREIGN KEY ("feedbackRequestToken") REFERENCES "feedback_request"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
