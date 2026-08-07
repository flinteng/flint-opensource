import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSendManagerWeeklyImpactTrackerSummary1689881910402
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ADD "sendManagerWeeklyImpactTrackerSummary" boolean NOT NULL DEFAULT true`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN "sendManagerWeeklyImpactTrackerSummary"`,
    );
  }
}
