import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionEnrollmentCreate1699574633920
  implements MigrationInterface
{
  name = 'ReflectionEnrollmentCreate1699574633920';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "reflection_enrollment" ("token" character varying NOT NULL, "organizationToken" character varying NOT NULL, "userToken" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "configurationToken" character varying, CONSTRAINT "REL_f6fd974d88f84c280fc2ea77e8" UNIQUE ("userToken"), CONSTRAINT "PK_4458e4ebe9bf77eb6baa1982e7b" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection_enrollment" ADD CONSTRAINT "fk_reflection_enrollment_organizationToken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection_enrollment" ADD CONSTRAINT "fk_reflection_enrollment_reflection_configuration" FOREIGN KEY ("configurationToken") REFERENCES "reflection_configuration"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection_enrollment" ADD CONSTRAINT "fk_reflection_enrollment_user" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection_enrollment" DROP CONSTRAINT "fk_reflection_enrollment_user"`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection_enrollment" DROP CONSTRAINT "fk_reflection_enrollment_reflection_configuration"`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection_enrollment" DROP CONSTRAINT "fk_reflection_enrollment_organizationToken"`,
    );
    await queryRunner.query(`DROP TABLE "reflection_enrollment"`);
  }
}
