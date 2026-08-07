import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReviewCycleAddPeerReviewCycleStarted1702832456568
  implements MigrationInterface
{
  name = 'ReviewCycleAddPeerReviewCycleStarted1702832456568';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "peerReviewCycleStarted" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "peer_review" ADD "reviewCycleToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "peer_review" ADD CONSTRAINT "FK_61c99104017e2afaee33d61b273" FOREIGN KEY ("reviewCycleToken") REFERENCES "review_cycle"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "peer_review" DROP CONSTRAINT "FK_61c99104017e2afaee33d61b273"`,
    );
    await queryRunner.query(
      `ALTER TABLE "peer_review" DROP COLUMN "reviewCycleToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "peerReviewCycleStarted"`,
    );
  }
}
