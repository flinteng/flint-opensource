import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReviewCycleBackfillPeerReviewTemplateToken1714066377633
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
    update review_cycle
    set "peerReviewTemplateToken" = 'frt_peer_factoryfix'
    where "peerReviewTemplateToken" IS NULL;
`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {}
}
