import { MigrationInterface, QueryRunner } from 'typeorm';

export class CampaignAddStartedDate1678219445656 implements MigrationInterface {
  name = 'CampaignAddStartedDate1678219445656';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "campaign" ADD "startedDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "campaign" DROP COLUMN "startedDate"`);
  }
}
