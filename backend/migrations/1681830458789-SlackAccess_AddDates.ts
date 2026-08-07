import { MigrationInterface, QueryRunner } from 'typeorm';

export class SlackAccessAddDates1681830458789 implements MigrationInterface {
  name = 'SlackAccessAddDates1681830458789';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "slack_access" ADD "createdDate" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "slack_access" ADD "updatedDate" TIMESTAMP NOT NULL DEFAULT now()`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "slack_access" DROP COLUMN "updatedDate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "slack_access" DROP COLUMN "createdDate"`,
    );
  }
}
