import { MigrationInterface, QueryRunner } from 'typeorm';

export class TaskAddUnqImpactAssignedToken1695154347892
  implements MigrationInterface
{
  name = 'TaskAddUnqImpactAssignedToken1695154347892';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE UNIQUE INDEX "unq_impact_assignedToken" ON "task" ("impactToken", "assignedToken")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."unq_impact_assignedToken"`);
  }
}
