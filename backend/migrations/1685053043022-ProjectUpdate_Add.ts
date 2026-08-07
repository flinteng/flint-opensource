import { MigrationInterface, QueryRunner } from 'typeorm';

export class ProjectUpdateAdd1685053043022 implements MigrationInterface {
  name = 'ProjectUpdateAdd1685053043022';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "project_update" ("token" character varying NOT NULL, "description" character varying, "organizationToken" character varying NOT NULL, "authorToken" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "projectToken" character varying, CONSTRAINT "PK_c449677d54750d5fca434d91608" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_2cbed77c00b1178fbfa4b24e8a" ON "project_update" ("description") `,
    );
    await queryRunner.query(
      `ALTER TABLE "project_update" ADD CONSTRAINT "FK_3bfc6517edb520e347fc8871e8f" FOREIGN KEY ("projectToken") REFERENCES "project"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "project_update" DROP CONSTRAINT "FK_3bfc6517edb520e347fc8871e8f"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_2cbed77c00b1178fbfa4b24e8a"`,
    );
    await queryRunner.query(`DROP TABLE "project_update"`);
  }
}
