import { MigrationInterface, QueryRunner } from 'typeorm';

export class AlignmentEnrollmentCreate1720626675487
  implements MigrationInterface
{
  name = 'AlignmentEnrollmentCreate1720626675487';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "alignment_enrollment" ("token" character varying NOT NULL, "organizationToken" character varying NOT NULL, "userToken" character varying NOT NULL, "enrolledAt" TIMESTAMP NOT NULL, "isWelcomeSent" boolean NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, "configurationToken" character varying, CONSTRAINT "PK_4b8e0e7015fbcf034d8cc85d50e" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "unq_alignment_enrollment_organizationToken_userToken" ON "alignment_enrollment" ("organizationToken", "userToken") WHERE "deletedDate" IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "alignment_enrollment" ADD CONSTRAINT "fk_alignment_enrollment_configurationToken" FOREIGN KEY ("configurationToken") REFERENCES "alignment_configuration"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "alignment_enrollment" ADD CONSTRAINT "fk_alignment_enrollment_userToken" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "alignment_enrollment" DROP CONSTRAINT "fk_alignment_enrollment_userToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "alignment_enrollment" DROP CONSTRAINT "fk_alignment_enrollment_configurationToken"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."unq_alignment_enrollment_organizationToken_userToken"`,
    );
    await queryRunner.query(`DROP TABLE "alignment_enrollment"`);
  }
}
