import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionRemoveVisibility1698264779656
  implements MigrationInterface
{
  name = 'ReflectionRemoveVisibility1698264779656';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection" DROP COLUMN "visibility"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection" ADD "visibility" character varying NOT NULL`,
    );
  }
}
