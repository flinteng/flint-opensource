import { MigrationInterface, QueryRunner } from 'typeorm';

export class Notification1683825993875 implements MigrationInterface {
  name = 'Notification1683825993875';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "notification" ("token" character varying NOT NULL, "type" character varying NOT NULL, "status" character varying NOT NULL DEFAULT 'CREATED', "userToken" character varying, "organizationToken" character varying NOT NULL, "campaignToken" character varying, "slackChannel" character varying, "error" character varying, "content" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_d2fecd0e4a9bca83e6b7752d579" PRIMARY KEY ("token"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "notification"`);
  }
}
