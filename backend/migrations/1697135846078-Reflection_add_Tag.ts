import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionAddTag1697135846078 implements MigrationInterface {
  name = 'ReflectionAddTag1697135846078';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection" ADD "tagTokens" jsonb NOT NULL DEFAULT '[]'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "reflection" DROP COLUMN "tagTokens"`);
  }
}
