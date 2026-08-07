import { MigrationInterface, QueryRunner } from 'typeorm';

export class FeedbackRemoveRatingWords1693689285947
  implements MigrationInterface
{
  name = 'FeedbackRemoveRatingWords1693689285947';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "feedback" DROP COLUMN "rating"`);
    await queryRunner.query(`ALTER TABLE "feedback" DROP COLUMN "words"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback" ADD "words" character varying array`,
    );
    await queryRunner.query(`ALTER TABLE "feedback" ADD "rating" integer`);
  }
}
