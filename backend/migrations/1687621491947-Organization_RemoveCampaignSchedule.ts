import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizationRemoveCampaignSchedule1687621491947
  implements MigrationInterface
{
  name = 'OrganizationRemoveCampaignSchedule1687621491947';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "campaignSchedule"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" ADD "campaignSchedule" character varying NOT NULL DEFAULT 'NONE'`,
    );
  }
}
