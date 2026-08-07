import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionAddProductName1707165243597
  implements MigrationInterface
{
  name = 'ReflectionAddProductName1707165243597';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection" ADD "productName" character varying NOT NULL DEFAULT 'REFLECTION'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection" DROP COLUMN "productName"`,
    );
  }
}
