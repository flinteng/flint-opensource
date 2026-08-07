import { MigrationInterface, QueryRunner } from 'typeorm';

export class RatingScoreAddSuggestedGuidance1683756546864
  implements MigrationInterface
{
  name = 'RatingScoreAddSuggestedGuidance1683756546864';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "rating_score" ADD "releasedDate" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "rating_score" ADD "suggestedGuidance" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "rating_score" ADD "suggestedGuidanceManager" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "rating_score" DROP COLUMN "suggestedGuidanceManager"`,
    );
    await queryRunner.query(
      `ALTER TABLE "rating_score" DROP COLUMN "suggestedGuidance"`,
    );
    await queryRunner.query(
      `ALTER TABLE "rating_score" DROP COLUMN "releasedDate"`,
    );
  }
}
