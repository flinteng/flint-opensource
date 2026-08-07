import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionCreate1695922021082 implements MigrationInterface {
  name = 'ReflectionCreate1695922021082';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "reflection" ("token" character varying NOT NULL, "organizationToken" character varying NOT NULL, "receiverToken" character varying NOT NULL, "authorToken" character varying NOT NULL, "visibility" character varying NOT NULL, "content" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, CONSTRAINT "PK_b8f6992925f44fe52ee5f08a8c2" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "reflection_accomplishments" ("reflectionToken" character varying NOT NULL, "impactToken" character varying NOT NULL, CONSTRAINT "PK_26b33beffb85e5a601303e4ba7e" PRIMARY KEY ("reflectionToken", "impactToken"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a504260e150c93ea7eadf2cfc4" ON "reflection_accomplishments" ("reflectionToken") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_e2ad7f47329762fb6809be51dd" ON "reflection_accomplishments" ("impactToken") `,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection" ADD CONSTRAINT "fk_reflection_organizationToken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection" ADD CONSTRAINT "fk_reflection_receiver" FOREIGN KEY ("receiverToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection" ADD CONSTRAINT "fk_reflection_author" FOREIGN KEY ("authorToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection_accomplishments" ADD CONSTRAINT "FK_a504260e150c93ea7eadf2cfc4e" FOREIGN KEY ("reflectionToken") REFERENCES "reflection"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection_accomplishments" ADD CONSTRAINT "FK_e2ad7f47329762fb6809be51dd4" FOREIGN KEY ("impactToken") REFERENCES "impact"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection_accomplishments" DROP CONSTRAINT "FK_e2ad7f47329762fb6809be51dd4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection_accomplishments" DROP CONSTRAINT "FK_a504260e150c93ea7eadf2cfc4e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection" DROP CONSTRAINT "fk_reflection_author"`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection" DROP CONSTRAINT "fk_reflection_receiver"`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection" DROP CONSTRAINT "fk_reflection_organizationToken"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_e2ad7f47329762fb6809be51dd"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_a504260e150c93ea7eadf2cfc4"`,
    );
    await queryRunner.query(`DROP TABLE "reflection_accomplishments"`);
    await queryRunner.query(`DROP TABLE "reflection"`);
  }
}
