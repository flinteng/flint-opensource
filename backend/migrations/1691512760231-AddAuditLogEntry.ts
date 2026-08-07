import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAuditLogEntry1691512760231 implements MigrationInterface {
  name = 'AddAuditLogEntry1691512760231';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "audit_log_entry" ("id" SERIAL NOT NULL, "entityToken" character varying NOT NULL, "action" character varying NOT NULL, "entity" jsonb NOT NULL DEFAULT '{}', "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_905deda75b16075725a02ef38a0" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_created_at" ON "audit_log_entry" ("createdDate") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_updated_at" ON "audit_log_entry" ("updatedDate") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_entityToken" ON "audit_log_entry" ("entityToken") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."idx_created_at"`);
    await queryRunner.query(`DROP INDEX "public"."idx_updated_at"`);
    await queryRunner.query(
      `DROP INDEX "public"."idx_organizationToken_entityToken"`,
    );
    await queryRunner.query(`DROP TABLE "audit_log_entry"`);
  }
}
