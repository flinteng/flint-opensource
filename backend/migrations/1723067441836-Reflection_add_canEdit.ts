import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionAddCanEdit1723067441836 implements MigrationInterface {
  name = 'ReflectionAddCanEdit1723067441836';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection" ADD "canEdit" boolean NOT NULL DEFAULT true`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "reflection" DROP COLUMN "canEdit"`);
  }
}
