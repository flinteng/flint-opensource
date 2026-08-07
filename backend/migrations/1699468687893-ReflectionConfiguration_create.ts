import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionConfigurationCreate1699468687893
  implements MigrationInterface
{
  name = 'ReflectionConfigurationCreate1699468687893';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "reflection_configuration" ("token" character varying NOT NULL, "organizationToken" character varying NOT NULL, "enabled" boolean NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, CONSTRAINT "REL_04965edf477eba9e48f9797d23" UNIQUE ("organizationToken"), CONSTRAINT "PK_7feb35e1cb8ae89f7a7e12ae75c" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection_configuration" ADD CONSTRAINT "fk_reflection_configuration_organizationToken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection_configuration" DROP CONSTRAINT "fk_reflection_configuration_organizationToken"`,
    );
    await queryRunner.query(`DROP TABLE "reflection_configuration"`);
  }
}
