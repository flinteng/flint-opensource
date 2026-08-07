import { MigrationInterface, QueryRunner } from 'typeorm';

export class FeedbackAddWords1683583391350 implements MigrationInterface {
  name = 'FeedbackAddWords1683583391350';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback" ADD "words" character varying array`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "feedback" DROP COLUMN "words"`);
  }
}
