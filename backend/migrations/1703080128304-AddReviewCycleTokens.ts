import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddReviewCycleTokens1703080128304 implements MigrationInterface {
  name = 'AddReviewCycleTokens1703080128304';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback" ADD "reviewCycleToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" ADD "reviewCycleToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ADD "reviewCycleToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback" ADD CONSTRAINT "FK_258b07a22afc6e00f1d48b33475" FOREIGN KEY ("reviewCycleToken") REFERENCES "review_cycle"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" ADD CONSTRAINT "FK_8872d5b44da4b6af5b72c76a8cc" FOREIGN KEY ("reviewCycleToken") REFERENCES "review_cycle"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ADD CONSTRAINT "FK_8a4aac53cdf03eaaf57756421fd" FOREIGN KEY ("reviewCycleToken") REFERENCES "review_cycle"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback_request" DROP CONSTRAINT "FK_8a4aac53cdf03eaaf57756421fd"`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" DROP CONSTRAINT "FK_8872d5b44da4b6af5b72c76a8cc"`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback" DROP CONSTRAINT "FK_258b07a22afc6e00f1d48b33475"`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback_request" DROP COLUMN "reviewCycleToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" DROP COLUMN "reviewCycleToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback" DROP COLUMN "reviewCycleToken"`,
    );
  }
}
