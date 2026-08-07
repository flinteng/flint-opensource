import { MigrationInterface, QueryRunner } from 'typeorm';

export class TaskAddReflection1698245667287 implements MigrationInterface {
  name = 'TaskAddReflection1698245667287';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "task" ADD "reflectionToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" ADD CONSTRAINT "UQ_2ed8a3af0af400bb0c0fb73bda9" UNIQUE ("reflectionToken")`,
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
      `ALTER TABLE "task" DROP CONSTRAINT "UQ_2ed8a3af0af400bb0c0fb73bda9"`,
    );
    await queryRunner.query(`ALTER TABLE "task" DROP COLUMN "reflectionToken"`);
  }
}
