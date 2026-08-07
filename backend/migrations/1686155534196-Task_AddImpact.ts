import { MigrationInterface, QueryRunner } from 'typeorm';

export class TaskAddImpact1686155534196 implements MigrationInterface {
  name = 'TaskAddImpact1686155534196';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "task" ADD "impactToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" ADD CONSTRAINT "FK_93650a0b5c01ca4f1f7638477a9" FOREIGN KEY ("impactToken") REFERENCES "impact"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "task" DROP CONSTRAINT "FK_93650a0b5c01ca4f1f7638477a9"`,
    );
    await queryRunner.query(`ALTER TABLE "task" DROP COLUMN "impactToken"`);
  }
}
