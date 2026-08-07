import { MigrationInterface, QueryRunner } from 'typeorm';

export class BedrockEnrollmentCreate1727827855962
  implements MigrationInterface
{
  name = 'BedrockEnrollmentCreate1727827855962';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "bedrock_enrollment" ("token" character varying NOT NULL, "organizationToken" character varying NOT NULL, "userToken" character varying NOT NULL, "enrolledAt" TIMESTAMP NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, "configurationToken" character varying, CONSTRAINT "PK_13c2cce6e6996bb7855b9f3abae" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "unq_bedrock_enrollment_orgToken_userToken" ON "bedrock_enrollment" ("organizationToken", "userToken") WHERE "deletedDate" IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "bedrock_enrollment" ADD CONSTRAINT "fk_bedrock_enrollment_organizationToken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "bedrock_enrollment" ADD CONSTRAINT "fk_bedrock_enrollment_userToken" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "bedrock_enrollment" ADD CONSTRAINT "fk_bedrock_enrollment_configurationToken" FOREIGN KEY ("configurationToken") REFERENCES "bedrock_configuration"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bedrock_enrollment" DROP CONSTRAINT "fk_bedrock_enrollment_configurationToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "bedrock_enrollment" DROP CONSTRAINT "fk_bedrock_enrollment_userToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "bedrock_enrollment" DROP CONSTRAINT "fk_bedrock_enrollment_organizationToken"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."unq_bedrock_enrollment_orgToken_userToken"`,
    );
    await queryRunner.query(`DROP TABLE "bedrock_enrollment"`);
  }
}
