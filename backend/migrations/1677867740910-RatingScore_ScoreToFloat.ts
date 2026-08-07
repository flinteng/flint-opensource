import { MigrationInterface, QueryRunner } from 'typeorm';

export class RatingScoreScoreToFloat1677867740910
  implements MigrationInterface
{
  name = 'RatingScoreScoreToFloat1677867740910';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "rating_score" DROP COLUMN "score"`);
    await queryRunner.query(
      `ALTER TABLE "rating_score" ADD "score" double precision NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "rating_score" DROP COLUMN "score"`);
    await queryRunner.query(
      `ALTER TABLE "rating_score" ADD "score" integer NOT NULL`,
    );
  }
}
