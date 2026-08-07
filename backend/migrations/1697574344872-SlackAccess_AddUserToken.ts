import { MigrationInterface, QueryRunner } from 'typeorm';

export class SlackAccessAddUserToken1697574344872
  implements MigrationInterface
{
  name = 'SlackAccessAddUserToken1697574344872';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "slack_access" ADD "userToken" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "slack_access" DROP COLUMN "userToken"`,
    );
  }
}
