import { MigrationInterface, QueryRunner } from 'typeorm';

export class ImpactAdd1685989590489 implements MigrationInterface {
  name = 'ImpactAdd1685989590489';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "impact" ("token" character varying NOT NULL, "title" character varying NOT NULL, "description" character varying NOT NULL, "date" TIMESTAMP NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "userToken" character varying, CONSTRAINT "PK_65ff30cbf11da5b2af80d2dbdb8" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "impact_collaborators_user" ("impactToken" character varying NOT NULL, "userToken" character varying NOT NULL, CONSTRAINT "PK_339a89fe02ca57ada40a347368a" PRIMARY KEY ("impactToken", "userToken"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_beea93bfe124b38f85dcbc6f7b" ON "impact_collaborators_user" ("impactToken") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d23d9841889e99da9040c8716c" ON "impact_collaborators_user" ("userToken") `,
    );
    await queryRunner.query(
      `ALTER TABLE "impact" ADD CONSTRAINT "FK_a74ad6c1a7ceb07d6741ad569e3" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "impact_collaborators_user" ADD CONSTRAINT "FK_beea93bfe124b38f85dcbc6f7b4" FOREIGN KEY ("impactToken") REFERENCES "impact"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "impact_collaborators_user" ADD CONSTRAINT "FK_d23d9841889e99da9040c8716c7" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "impact_collaborators_user" DROP CONSTRAINT "FK_d23d9841889e99da9040c8716c7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "impact_collaborators_user" DROP CONSTRAINT "FK_beea93bfe124b38f85dcbc6f7b4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "impact" DROP CONSTRAINT "FK_a74ad6c1a7ceb07d6741ad569e3"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_d23d9841889e99da9040c8716c"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_beea93bfe124b38f85dcbc6f7b"`,
    );
    await queryRunner.query(`DROP TABLE "impact_collaborators_user"`);
    await queryRunner.query(`DROP TABLE "impact"`);
  }
}
