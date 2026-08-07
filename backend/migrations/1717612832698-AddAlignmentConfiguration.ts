import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAlignmentConfiguration1717612832698
  implements MigrationInterface
{
  name = 'AddAlignmentConfiguration1717612832698';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "alignment_configuration" ("token" character varying NOT NULL, "groupToken" character varying NOT NULL, "organizationToken" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, CONSTRAINT "PK_8236c089276ed4fc0c219118b06" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "group" ("token" character varying NOT NULL, "organizationToken" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, CONSTRAINT "PK_b5ce08441a40d94813325e9bee1" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "group_included_users_user" ("groupToken" character varying NOT NULL, "userToken" character varying NOT NULL, CONSTRAINT "PK_f91e85b794871c81b683b60bb93" PRIMARY KEY ("groupToken", "userToken"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_bfc957f4fc68b67df16e347a36" ON "group_included_users_user" ("groupToken") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_76f59466e7110188a7b14c5a7d" ON "group_included_users_user" ("userToken") `,
    );
    await queryRunner.query(
      `ALTER TABLE "group_included_users_user" ADD CONSTRAINT "FK_bfc957f4fc68b67df16e347a362" FOREIGN KEY ("groupToken") REFERENCES "group"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "group_included_users_user" ADD CONSTRAINT "FK_76f59466e7110188a7b14c5a7dc" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "group_included_users_user" DROP CONSTRAINT "FK_76f59466e7110188a7b14c5a7dc"`,
    );
    await queryRunner.query(
      `ALTER TABLE "group_included_users_user" DROP CONSTRAINT "FK_bfc957f4fc68b67df16e347a362"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_76f59466e7110188a7b14c5a7d"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_bfc957f4fc68b67df16e347a36"`,
    );
    await queryRunner.query(`DROP TABLE "group_included_users_user"`);
    await queryRunner.query(`DROP TABLE "group"`);
    await queryRunner.query(`DROP TABLE "alignment_configuration"`);
  }
}
