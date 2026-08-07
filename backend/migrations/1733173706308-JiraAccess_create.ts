import { MigrationInterface, QueryRunner } from 'typeorm';

export class JiraAccessCreate1733173706308 implements MigrationInterface {
  name = 'JiraAccessCreate1733173706308';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "jira_access" ("token" character varying NOT NULL, "organizationToken" character varying NOT NULL, "rawAccessToken" character varying NOT NULL, "rawRefreshToken" character varying NOT NULL, "accessTokenExpiresAt" TIMESTAMP NOT NULL, "refreshTokenExpiresAt" TIMESTAMP NOT NULL, "linkedByUserToken" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, CONSTRAINT "PK_798109f6b6c817e36fa37292092" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "unq_jira_access_organizationToken" ON "jira_access" ("organizationToken") `,
    );
    await queryRunner.query(
      `ALTER TABLE "jira_access" ADD CONSTRAINT "fk_jira_access_organizationToken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "jira_access" ADD CONSTRAINT "fk_jira_access_linkedByUserToken" FOREIGN KEY ("linkedByUserToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "jira_access" DROP CONSTRAINT "fk_jira_access_linkedByUserToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "jira_access" DROP CONSTRAINT "fk_jira_access_organizationToken"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."unq_jira_access_organizationToken"`,
    );
    await queryRunner.query(`DROP TABLE "jira_access"`);
  }
}
