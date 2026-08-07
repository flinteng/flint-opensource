import { MigrationInterface, QueryRunner } from 'typeorm';

export class GithubAccess1689615623863 implements MigrationInterface {
  name = 'GithubAccess1689615623863';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "github_access" ("token" character varying NOT NULL, "accessToken" character varying NOT NULL, "scope" character varying NOT NULL, "entityToken" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_fce399d8a3188d25ff0d7e8f581" PRIMARY KEY ("token"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "github_access"`);
  }
}
