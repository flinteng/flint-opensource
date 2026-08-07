import { MigrationInterface, QueryRunner } from 'typeorm';

export class RatingScoreAddType1683661508707 implements MigrationInterface {
  name = 'RatingScoreAddType1683661508707';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "rating_score" ADD "type" character varying NOT NULL DEFAULT 'RATING'`,
    );
    await queryRunner.query(
      `ALTER TABLE "rating_score" ADD "words" character varying array`,
    );
    await queryRunner.query(
      `ALTER TABLE "rating_score" ALTER COLUMN "score" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "rating_score" ALTER COLUMN "score" SET NOT NULL`,
    );
    await queryRunner.query(`ALTER TABLE "rating_score" DROP COLUMN "words"`);
    await queryRunner.query(`ALTER TABLE "rating_score" DROP COLUMN "type"`);
  }
}
