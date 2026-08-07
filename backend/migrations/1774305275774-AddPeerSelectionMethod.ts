import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPeerSelectionMethod1774305275774 implements MigrationInterface {
  name = 'AddPeerSelectionMethod1774305275774';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "peerReviewSelectionMethod" character varying NOT NULL DEFAULT 'SELF_WITH_APPROVAL'`,
    );
    await queryRunner.query(
      `ALTER TABLE "peer_review" ADD "selectionMethod" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "peer_review" DROP COLUMN "selectionMethod"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "peerReviewSelectionMethod"`,
    );
  }
}
