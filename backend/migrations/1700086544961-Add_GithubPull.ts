import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddGithubPull1700086544961 implements MigrationInterface {
  name = 'AddGithubPull1700086544961';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "github_pull" ("token" character varying NOT NULL, "url" character varying NOT NULL, "title" character varying NOT NULL, "userLogin" character varying NOT NULL, "installationId" integer NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_4de6bbe8fc8333d988ab73fac61" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization" ADD "githubInstallationId" integer`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "githubInstallationId"`,
    );
    await queryRunner.query(`DROP TABLE "github_pull"`);
  }
}
