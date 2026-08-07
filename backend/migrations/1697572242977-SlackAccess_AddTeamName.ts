import { MigrationInterface, QueryRunner } from 'typeorm';

export class SlackAccessAddTeamName1697572242977 implements MigrationInterface {
  name = 'SlackAccessAddTeamName1697572242977';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "slack_access" ADD "teamName" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "slack_access" DROP COLUMN "teamName"`,
    );
  }
}
