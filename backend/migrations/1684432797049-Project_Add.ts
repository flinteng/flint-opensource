import { MigrationInterface, QueryRunner } from 'typeorm';

export class ProjectAdd1684432797049 implements MigrationInterface {
  name = 'ProjectAdd1684432797049';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "project" ("token" character varying NOT NULL, "name" character varying NOT NULL, "description" character varying, "organizationToken" character varying, "ownerToken" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_5b72011425abe872d2defa8809c" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_dedfea394088ed136ddadeee89" ON "project" ("name") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d04865be9fcf7a194226b74b91" ON "project" ("description") `,
    );
    await queryRunner.query(
      `CREATE TABLE "project_members_user" ("projectToken" character varying NOT NULL, "userToken" character varying NOT NULL, CONSTRAINT "PK_17f61dd534e331f7a1cc500e1ba" PRIMARY KEY ("projectToken", "userToken"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_55b46bdc814f1c464dafa9d153" ON "project_members_user" ("projectToken") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_eac0474451f1306414919cec64" ON "project_members_user" ("userToken") `,
    );
    await queryRunner.query(
      `ALTER TABLE "project_members_user" ADD CONSTRAINT "FK_55b46bdc814f1c464dafa9d1531" FOREIGN KEY ("projectToken") REFERENCES "project"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "project_members_user" ADD CONSTRAINT "FK_eac0474451f1306414919cec646" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "project_members_user" DROP CONSTRAINT "FK_eac0474451f1306414919cec646"`,
    );
    await queryRunner.query(
      `ALTER TABLE "project_members_user" DROP CONSTRAINT "FK_55b46bdc814f1c464dafa9d1531"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_eac0474451f1306414919cec64"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_55b46bdc814f1c464dafa9d153"`,
    );
    await queryRunner.query(`DROP TABLE "project_members_user"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_d04865be9fcf7a194226b74b91"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_dedfea394088ed136ddadeee89"`,
    );
    await queryRunner.query(`DROP TABLE "project"`);
  }
}
