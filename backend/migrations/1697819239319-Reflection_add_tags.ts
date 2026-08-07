import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionAddTags1697819239319 implements MigrationInterface {
  name = 'ReflectionAddTags1697819239319';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "reflection_tags" ("reflectionToken" character varying NOT NULL, "tagToken" character varying NOT NULL, CONSTRAINT "PK_8b159ce2eddb36594c272eb4e04" PRIMARY KEY ("reflectionToken", "tagToken"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c34b19202455b4c6fe2993e0e4" ON "reflection_tags" ("reflectionToken") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_8a50cb52414ade9cad68d8e3c2" ON "reflection_tags" ("tagToken") `,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection_tags" ADD CONSTRAINT "FK_c34b19202455b4c6fe2993e0e4f" FOREIGN KEY ("reflectionToken") REFERENCES "reflection"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection_tags" ADD CONSTRAINT "FK_8a50cb52414ade9cad68d8e3c21" FOREIGN KEY ("tagToken") REFERENCES "tag"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection_tags" DROP CONSTRAINT "FK_8a50cb52414ade9cad68d8e3c21"`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection_tags" DROP CONSTRAINT "FK_c34b19202455b4c6fe2993e0e4f"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_8a50cb52414ade9cad68d8e3c2"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_c34b19202455b4c6fe2993e0e4"`,
    );
    await queryRunner.query(`DROP TABLE "reflection_tags"`);
  }
}
