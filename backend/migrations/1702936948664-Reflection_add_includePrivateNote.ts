import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionAddIncludePrivateNote1702936948664
  implements MigrationInterface
{
  name = 'ReflectionAddIncludePrivateNote1702936948664';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection" ADD "includePrivateNote" boolean NOT NULL DEFAULT true`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection" DROP COLUMN "includePrivateNote"`,
    );
  }
}
