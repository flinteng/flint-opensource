import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizationAddCampaignSchedule1678286607839
  implements MigrationInterface
{
  name = 'OrganizationAddCampaignSchedule1678286607839';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" ADD "campaignSchedule" character varying NOT NULL DEFAULT 'NONE'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "campaignSchedule"`,
    );
  }
}
