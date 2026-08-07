import { MigrationInterface, QueryRunner } from 'typeorm';

export class FeedbackAddRatingFeedbackRequest1677699016189
  implements MigrationInterface
{
  name = 'FeedbackAddRatingFeedbackRequest1677699016189';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "feedback" ADD "rating" integer`);
    await queryRunner.query(
      `ALTER TABLE "feedback" ADD "questionToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback" ADD "feedbackRequestToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback" ADD CONSTRAINT "UQ_2d565845356ba6212b41318c9d8" UNIQUE ("feedbackRequestToken")`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback" ALTER COLUMN "text" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback" ADD CONSTRAINT "FK_2d565845356ba6212b41318c9d8" FOREIGN KEY ("feedbackRequestToken") REFERENCES "feedback_request"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback" DROP CONSTRAINT "FK_2d565845356ba6212b41318c9d8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback" ALTER COLUMN "text" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback" DROP CONSTRAINT "UQ_2d565845356ba6212b41318c9d8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback" DROP COLUMN "feedbackRequestToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback" DROP COLUMN "questionToken"`,
    );
    await queryRunner.query(`ALTER TABLE "feedback" DROP COLUMN "rating"`);
  }
}
