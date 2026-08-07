import { MigrationInterface, QueryRunner } from 'typeorm';

export class CampaignAddSchedule1678912824833 implements MigrationInterface {
  name = 'CampaignAddSchedule1678912824833';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "campaign" RENAME COLUMN "type" TO "schedule"`,
    );
    await queryRunner.query(
      `ALTER TABLE "campaign" ALTER COLUMN "schedule" SET DEFAULT 'NONE'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "campaign" ALTER COLUMN "schedule" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "campaign" RENAME COLUMN "schedule" TO "type"`,
    );
  }
}
