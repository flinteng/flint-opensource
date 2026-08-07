import { MigrationInterface, QueryRunner } from 'typeorm';

export class OneOnOneAddDocuments1677090084701 implements MigrationInterface {
  name = 'OneOnOneAddDocuments1677090084701';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "one_on_one_documents_document" ("oneOnOneToken" character varying NOT NULL, "documentToken" character varying NOT NULL, CONSTRAINT "PK_3bbe9bd26213ebdd3303c976b4c" PRIMARY KEY ("oneOnOneToken", "documentToken"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_2c2bb0d144f3f16b4ef220b4b0" ON "one_on_one_documents_document" ("oneOnOneToken") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_28e334d6b24aaace6e1bf9ebef" ON "one_on_one_documents_document" ("documentToken") `,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one_documents_document" ADD CONSTRAINT "FK_2c2bb0d144f3f16b4ef220b4b04" FOREIGN KEY ("oneOnOneToken") REFERENCES "one_on_one"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one_documents_document" ADD CONSTRAINT "FK_28e334d6b24aaace6e1bf9ebef2" FOREIGN KEY ("documentToken") REFERENCES "document"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "one_on_one_documents_document" DROP CONSTRAINT "FK_28e334d6b24aaace6e1bf9ebef2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one_documents_document" DROP CONSTRAINT "FK_2c2bb0d144f3f16b4ef220b4b04"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_28e334d6b24aaace6e1bf9ebef"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_2c2bb0d144f3f16b4ef220b4b0"`,
    );
    await queryRunner.query(`DROP TABLE "one_on_one_documents_document"`);
  }
}
