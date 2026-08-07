import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddOneOnOneRelationship1715704226487
  implements MigrationInterface
{
  name = 'AddOneOnOneRelationship1715704226487';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "one_on_one_relationship" ("token" character varying NOT NULL, "organizationToken" character varying NOT NULL, "ownerUserToken" character varying NOT NULL, "counterpartUserToken" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, CONSTRAINT "PK_49990c61165e154da72a6d8a42a" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ADD "relationshipToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one_relationship" ADD CONSTRAINT "FK_cc21774cfb256afefce1ec95053" FOREIGN KEY ("ownerUserToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one_relationship" ADD CONSTRAINT "FK_72e5a6bf8a69e248cdbaa4da875" FOREIGN KEY ("counterpartUserToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ADD CONSTRAINT "FK_05456a0ebf04bbd32b9202f6f09" FOREIGN KEY ("relationshipToken") REFERENCES "one_on_one_relationship"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "one_on_one" DROP CONSTRAINT "FK_05456a0ebf04bbd32b9202f6f09"`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one_relationship" DROP CONSTRAINT "FK_72e5a6bf8a69e248cdbaa4da875"`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one_relationship" DROP CONSTRAINT "FK_cc21774cfb256afefce1ec95053"`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" DROP COLUMN "relationshipToken"`,
    );
    await queryRunner.query(`DROP TABLE "one_on_one_relationship"`);
  }
}
