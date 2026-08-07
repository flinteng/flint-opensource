import { MigrationInterface, QueryRunner } from 'typeorm';

export class CampaignAddFeedbackSentDate1683846777077
  implements MigrationInterface
{
  name = 'CampaignAddFeedbackSentDate1683846777077';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "campaign" ADD "feedbackSentDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "campaign" DROP COLUMN "feedbackSentDate"`,
    );
  }
}
