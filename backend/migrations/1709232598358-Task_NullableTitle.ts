import { MigrationInterface, QueryRunner } from 'typeorm';

export class TaskNullableTitle1709232598358 implements MigrationInterface {
  name = 'TaskNullableTitle1709232598358';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "task" ALTER COLUMN "title" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "task" ALTER COLUMN "title" SET NOT NULL`,
    );
  }
}
