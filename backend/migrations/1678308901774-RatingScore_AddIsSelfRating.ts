import { MigrationInterface, QueryRunner } from 'typeorm';

export class RatingScoreAddIsSelfRating1678308901774
  implements MigrationInterface
{
  name = 'RatingScoreAddIsSelfRating1678308901774';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "rating_score" ADD "isSelfRating" boolean NOT NULL DEFAULT false`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "rating_score" DROP COLUMN "isSelfRating"`,
    );
  }
}
