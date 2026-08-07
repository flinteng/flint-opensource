import { MigrationInterface, QueryRunner } from 'typeorm';

export class SuggestedEntry1690919629700 implements MigrationInterface {
  name = 'SuggestedEntry1690919629700';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "suggested_entry" ("token" character varying NOT NULL, "title" character varying NOT NULL, "description" character varying, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "userToken" character varying, "suggestorToken" character varying, CONSTRAINT "PK_41226b4fd74433b91a4585f53b3" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "suggested_entry_collaborators_user" ("suggestedEntryToken" character varying NOT NULL, "userToken" character varying NOT NULL, CONSTRAINT "PK_dd5f77b5e1fd2ddc09bbd4fd879" PRIMARY KEY ("suggestedEntryToken", "userToken"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fba680eb8d1df27044c6aabc3d" ON "suggested_entry_collaborators_user" ("suggestedEntryToken") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_90faed289b1a139151027675de" ON "suggested_entry_collaborators_user" ("userToken") `,
    );
    await queryRunner.query(
      `ALTER TABLE "suggested_entry" ADD CONSTRAINT "FK_8f37f033c13693e23ddc09e466f" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "suggested_entry" ADD CONSTRAINT "FK_c14cdbaad360024caabddff342f" FOREIGN KEY ("suggestorToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "suggested_entry_collaborators_user" ADD CONSTRAINT "FK_fba680eb8d1df27044c6aabc3dd" FOREIGN KEY ("suggestedEntryToken") REFERENCES "suggested_entry"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "suggested_entry_collaborators_user" ADD CONSTRAINT "FK_90faed289b1a139151027675dee" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "suggested_entry_collaborators_user" DROP CONSTRAINT "FK_90faed289b1a139151027675dee"`,
    );
    await queryRunner.query(
      `ALTER TABLE "suggested_entry_collaborators_user" DROP CONSTRAINT "FK_fba680eb8d1df27044c6aabc3dd"`,
    );
    await queryRunner.query(
      `ALTER TABLE "suggested_entry" DROP CONSTRAINT "FK_c14cdbaad360024caabddff342f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "suggested_entry" DROP CONSTRAINT "FK_8f37f033c13693e23ddc09e466f"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_90faed289b1a139151027675de"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_fba680eb8d1df27044c6aabc3d"`,
    );
    await queryRunner.query(`DROP TABLE "suggested_entry_collaborators_user"`);
    await queryRunner.query(`DROP TABLE "suggested_entry"`);
  }
}
