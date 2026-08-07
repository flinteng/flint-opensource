import { MigrationInterface, QueryRunner } from 'typeorm';

export class TagCreate1697565873408 implements MigrationInterface {
  name = 'TagCreate1697565873408';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "tag" ("token" character varying NOT NULL, "organizationToken" character varying NOT NULL, "label" character varying NOT NULL, "position" integer NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, "groupToken" character varying, CONSTRAINT "PK_87ff8112dd49a8b3b72afdefaf7" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "tag_group" ("token" character varying NOT NULL, "organizationToken" character varying NOT NULL, "name" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, CONSTRAINT "PK_731777f29a05830a46146b20cae" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "tag" ADD CONSTRAINT "fk_tag_organizationToken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "tag" ADD CONSTRAINT "fk_tag_groupToken" FOREIGN KEY ("groupToken") REFERENCES "tag_group"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "tag_group" ADD CONSTRAINT "fk_tag_group_organizationToken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "tag_group" DROP CONSTRAINT "fk_tag_group_organizationToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "tag" DROP CONSTRAINT "fk_tag_groupToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "tag" DROP CONSTRAINT "fk_tag_organizationToken"`,
    );
    await queryRunner.query(`DROP TABLE "tag_group"`);
    await queryRunner.query(`DROP TABLE "tag"`);
  }
}
