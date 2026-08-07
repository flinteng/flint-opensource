import { MigrationInterface, QueryRunner } from 'typeorm';

export class PeerReviewShareMode1731677266487 implements MigrationInterface {
  name = 'PeerReviewShareMode1731677266487';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "peerReviewShareMode" character varying NOT NULL DEFAULT 'SHARED'`,
    );
    await queryRunner.query(
      `ALTER TABLE "peer_review" ADD "shareMode" character varying NOT NULL DEFAULT 'SHARED'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "peer_review" DROP COLUMN "shareMode"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "peerReviewShareMode"`,
    );
  }
}
