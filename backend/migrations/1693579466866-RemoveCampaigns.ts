import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveCampaigns1693579466866 implements MigrationInterface {
  name = 'RemoveCampaigns1693579466866';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "task" DROP CONSTRAINT "FK_b93934b645355adf84acea4407c"`,
    );
    await queryRunner.query(`DROP TABLE "rating_score"`);
    await queryRunner.query(`DROP TABLE "campaign"`);
    await queryRunner.query(`ALTER TABLE "event" DROP COLUMN "campaignToken"`);
    await queryRunner.query(
      `ALTER TABLE "event" DROP COLUMN "ratingScoreToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback" DROP COLUMN "campaignToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN "feedbackDimensions"`,
    );
    await queryRunner.query(`DROP TABLE "user_peers_user"`);
    await queryRunner.query(`ALTER TABLE "task" DROP COLUMN "campaignToken"`);
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "minSourceFeedbackPeers"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "minSourceFeedbackPeerRatings"`,
    );
    await queryRunner.query(
      `ALTER TABLE "notification" DROP COLUMN "campaignToken"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // not safely reversible.
  }
}
