import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionDropTagTokens1698070706715
  implements MigrationInterface
{
  name = 'ReflectionDropTagTokens1698070706715';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "reflection" DROP COLUMN "tagTokens"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection" ADD "tagTokens" jsonb NOT NULL DEFAULT '[]'`,
    );
  }
}
