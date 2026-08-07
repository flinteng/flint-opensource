import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionResponseCreate1698416755749
  implements MigrationInterface
{
  name = 'ReflectionResponseCreate1698416755749';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "reflection_response" ("token" character varying NOT NULL, "organizationToken" character varying NOT NULL, "questionToken" character varying NOT NULL, "content" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, "reflectionToken" character varying, CONSTRAINT "PK_c695616f13883765fa087097370" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection_response" ADD CONSTRAINT "fk_reflection_organizationToken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection_response" ADD CONSTRAINT "fk_reflection_response_reflectionToken" FOREIGN KEY ("reflectionToken") REFERENCES "reflection"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection_response" DROP CONSTRAINT "fk_reflection_response_reflectionToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection_response" DROP CONSTRAINT "fk_reflection_organizationToken"`,
    );
    await queryRunner.query(`DROP TABLE "reflection_response"`);
  }
}
