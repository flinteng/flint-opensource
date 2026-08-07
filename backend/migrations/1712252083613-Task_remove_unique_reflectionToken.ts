import { MigrationInterface, QueryRunner } from 'typeorm';

export class TaskRemoveUniqueReflectionToken1712252083613
  implements MigrationInterface
{
  name = 'TaskRemoveUniqueReflectionToken1712252083613';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "task" DROP CONSTRAINT "fk_task_reflection"`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" DROP CONSTRAINT "UQ_2ed8a3af0af400bb0c0fb73bda9"`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" ADD CONSTRAINT "fk_task_reflection" FOREIGN KEY ("reflectionToken") REFERENCES "reflection"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "task" DROP CONSTRAINT "fk_task_reflection"`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" ADD CONSTRAINT "UQ_2ed8a3af0af400bb0c0fb73bda9" UNIQUE ("reflectionToken")`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" ADD CONSTRAINT "fk_task_reflection" FOREIGN KEY ("reflectionToken") REFERENCES "reflection"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
