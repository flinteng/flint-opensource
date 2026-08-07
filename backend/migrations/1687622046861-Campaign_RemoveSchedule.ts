import { MigrationInterface, QueryRunner } from 'typeorm';

export class CampaignRemoveSchedule1687622046861 implements MigrationInterface {
  name = 'CampaignRemoveSchedule1687622046861';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "campaign" DROP COLUMN "schedule"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "campaign" ADD "schedule" character varying NOT NULL DEFAULT 'NONE'`,
    );
  }
}
