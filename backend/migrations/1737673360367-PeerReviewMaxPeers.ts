import { MigrationInterface, QueryRunner } from 'typeorm';

export class PeerReviewMaxPeers1737673360367 implements MigrationInterface {
  name = 'PeerReviewMaxPeers1737673360367';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "peerReviewMaxPeersPerParticipant" integer NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "peerReviewMaxRequestsPerPeer" integer NOT NULL DEFAULT '0'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "peerReviewMaxRequestsPerPeer"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "peerReviewMaxPeersPerParticipant"`,
    );
  }
}
