import { MigrationInterface, QueryRunner } from 'typeorm';

export class FeedbackAddCampaignToken1677866294669
  implements MigrationInterface
{
  name = 'FeedbackAddCampaignToken1677866294669';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback" ADD "campaignToken" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback" DROP COLUMN "campaignToken"`,
    );
  }
}
