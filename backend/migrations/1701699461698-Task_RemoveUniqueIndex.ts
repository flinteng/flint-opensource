import { MigrationInterface, QueryRunner } from 'typeorm';

export class TaskRemoveUniqueIndex1701699461698 implements MigrationInterface {
  name = 'TaskRemoveUniqueIndex1701699461698';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."unq_impact_assignedToken"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE UNIQUE INDEX "unq_impact_assignedToken" ON "task" ("assignedToken", "impactToken") `,
    );
  }
}
