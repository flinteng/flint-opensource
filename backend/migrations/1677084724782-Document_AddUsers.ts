import { MigrationInterface, QueryRunner } from 'typeorm';

export class DocumentAddUsers1677084724782 implements MigrationInterface {
  name = 'DocumentAddUsers1677084724782';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "document_users_user" ("documentToken" character varying NOT NULL, "userToken" character varying NOT NULL, CONSTRAINT "PK_c6b2c460198739d030b397a63ce" PRIMARY KEY ("documentToken", "userToken"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_96d2097035889742dbb1d3e72a" ON "document_users_user" ("documentToken") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_63827970ded8757b97a646afba" ON "document_users_user" ("userToken") `,
    );
    await queryRunner.query(
      `ALTER TABLE "document_users_user" ADD CONSTRAINT "FK_96d2097035889742dbb1d3e72a3" FOREIGN KEY ("documentToken") REFERENCES "document"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_users_user" ADD CONSTRAINT "FK_63827970ded8757b97a646afbaa" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "document_users_user" DROP CONSTRAINT "FK_63827970ded8757b97a646afbaa"`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_users_user" DROP CONSTRAINT "FK_96d2097035889742dbb1d3e72a3"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_63827970ded8757b97a646afba"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_96d2097035889742dbb1d3e72a"`,
    );
    await queryRunner.query(`DROP TABLE "document_users_user"`);
  }
}
