import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionAddIncludeWork1702666646068
  implements MigrationInterface
{
  name = 'ReflectionAddIncludeWork1702666646068';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection" ADD "includeWork" boolean NOT NULL DEFAULT true`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection" DROP COLUMN "includeWork"`,
    );
  }
}
