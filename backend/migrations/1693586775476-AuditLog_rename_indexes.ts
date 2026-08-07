import { MigrationInterface, QueryRunner } from 'typeorm';

export class AuditLogRenameIndexes1693586775476 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER INDEX "public"."idx_created_at" RENAME TO "idx_audit_log_entry_createdDate"`,
    );
    await queryRunner.query(
      `ALTER INDEX "public"."idx_updated_at" RENAME TO "idx_audit_log_entry_updatedDate"`,
    );
    await queryRunner.query(
      `ALTER INDEX "public"."idx_entityToken" RENAME TO "idx_audit_log_entry_entityToken" `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER INDEX "public"."idx_audit_log_entry_createdDate" RENAME TO "idx_created_at"`,
    );
    await queryRunner.query(
      `ALTER INDEX "public"."idx_audit_log_entry_updatedDate" RENAME TO "idx_updated_at"`,
    );
    await queryRunner.query(
      `ALTER INDEX "public"."idx_audit_log_entry_entityToken" RENAME TO "idx_entityToken" `,
    );
  }
}
