import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizationAddFeatureToggles1687370853631
  implements MigrationInterface
{
  name = 'OrganizationAddFeatureToggles1687370853631';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" ADD "campaignFeedbackEnabled" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization" ADD "impactTrackerEnabled" boolean NOT NULL DEFAULT true`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "impactTrackerEnabled"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "campaignFeedbackEnabled"`,
    );
  }
}
