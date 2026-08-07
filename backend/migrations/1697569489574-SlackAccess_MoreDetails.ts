import { MigrationInterface, QueryRunner } from 'typeorm';

export class SlackAccessMoreDetails1697569489574 implements MigrationInterface {
  name = 'SlackAccessMoreDetails1697569489574';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "slack_access" ADD "botUserId" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "slack_access" ADD "scope" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "slack_access" ADD "accessResponse" jsonb`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "slack_access" DROP COLUMN "accessResponse"`,
    );
    await queryRunner.query(`ALTER TABLE "slack_access" DROP COLUMN "scope"`);
    await queryRunner.query(
      `ALTER TABLE "slack_access" DROP COLUMN "botUserId"`,
    );
  }
}
