import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReviewCycleAddPeerReviewTemplateToken1714064819119
  implements MigrationInterface
{
  name = 'ReviewCycleAddPeerReviewTemplateToken1714064819119';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "peerReviewTemplateToken" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "peerReviewTemplateToken"`,
    );
  }
}
