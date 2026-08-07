import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSlackAccess1681233207213 implements MigrationInterface {
  name = 'AddSlackAccess1681233207213';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "slack_access" ("token" character varying NOT NULL, "slackId" character varying NOT NULL, "accessToken" character varying NOT NULL, "organizationToken" character varying NOT NULL, CONSTRAINT "PK_b2dfa4bf7da6b1506bf1f416ed3" PRIMARY KEY ("token"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "slack_access"`);
  }
}
