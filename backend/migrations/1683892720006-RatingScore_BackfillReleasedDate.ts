import { MigrationInterface, QueryRunner } from 'typeorm';

export class RatingScoreBackfillReleasedDate1683892720006
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "rating_score" SET "releasedDate" = NOW() WHERE "releasedDate" IS NULL`,
    );
    await queryRunner.query(
      `UPDATE "campaign" SET "feedbackSentDate" = NOW() WHERE "feedbackSentDate" IS null AND "endedDate" IS NOT null `,
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-empty-function, @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
