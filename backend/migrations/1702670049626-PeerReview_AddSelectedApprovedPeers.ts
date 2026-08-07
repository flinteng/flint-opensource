import { MigrationInterface, QueryRunner } from 'typeorm';

export class PeerReviewAddSelectedApprovedPeers1702670049626
  implements MigrationInterface
{
  name = 'PeerReviewAddSelectedApprovedPeers1702670049626';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "peer_review_selected_peers_user" ("peerReviewToken" character varying NOT NULL, "userToken" character varying NOT NULL, CONSTRAINT "PK_19ca5d37976f0a146874c94b190" PRIMARY KEY ("peerReviewToken", "userToken"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fdd9059b42cb4539944c8acb6b" ON "peer_review_selected_peers_user" ("peerReviewToken") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_be5b9b11242557980db002b998" ON "peer_review_selected_peers_user" ("userToken") `,
    );
    await queryRunner.query(
      `CREATE TABLE "peer_review_approved_peers_user" ("peerReviewToken" character varying NOT NULL, "userToken" character varying NOT NULL, CONSTRAINT "PK_43e9a10fa0b0784855d24c983d2" PRIMARY KEY ("peerReviewToken", "userToken"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fdfae90a10f75d2d16e5de48d4" ON "peer_review_approved_peers_user" ("peerReviewToken") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_8a6c30ee05dd031699d44ae2c4" ON "peer_review_approved_peers_user" ("userToken") `,
    );
    await queryRunner.query(
      `ALTER TABLE "peer_review_selected_peers_user" ADD CONSTRAINT "FK_fdd9059b42cb4539944c8acb6b6" FOREIGN KEY ("peerReviewToken") REFERENCES "peer_review"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "peer_review_selected_peers_user" ADD CONSTRAINT "FK_be5b9b11242557980db002b998d" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "peer_review_approved_peers_user" ADD CONSTRAINT "FK_fdfae90a10f75d2d16e5de48d49" FOREIGN KEY ("peerReviewToken") REFERENCES "peer_review"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "peer_review_approved_peers_user" ADD CONSTRAINT "FK_8a6c30ee05dd031699d44ae2c43" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "peer_review_approved_peers_user" DROP CONSTRAINT "FK_8a6c30ee05dd031699d44ae2c43"`,
    );
    await queryRunner.query(
      `ALTER TABLE "peer_review_approved_peers_user" DROP CONSTRAINT "FK_fdfae90a10f75d2d16e5de48d49"`,
    );
    await queryRunner.query(
      `ALTER TABLE "peer_review_selected_peers_user" DROP CONSTRAINT "FK_be5b9b11242557980db002b998d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "peer_review_selected_peers_user" DROP CONSTRAINT "FK_fdd9059b42cb4539944c8acb6b6"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_8a6c30ee05dd031699d44ae2c4"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_fdfae90a10f75d2d16e5de48d4"`,
    );
    await queryRunner.query(`DROP TABLE "peer_review_approved_peers_user"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_be5b9b11242557980db002b998"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_fdd9059b42cb4539944c8acb6b"`,
    );
    await queryRunner.query(`DROP TABLE "peer_review_selected_peers_user"`);
  }
}
