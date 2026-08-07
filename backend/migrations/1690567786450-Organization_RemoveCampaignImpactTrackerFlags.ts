import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizationRemoveCampaignImpactTrackerFlags1690567786450
  implements MigrationInterface
{
  name = 'OrganizationRemoveCampaignImpactTrackerFlags1690567786450';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "impactTrackerEnabled"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "campaignFeedbackEnabled"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" ADD "campaignFeedbackEnabled" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization" ADD "impactTrackerEnabled" boolean NOT NULL DEFAULT true`,
    );
  }
}
