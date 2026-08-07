import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionAddTitlePrivateNoteTextContext1698083159027
  implements MigrationInterface
{
  name = 'ReflectionAddTitlePrivateNoteTextContext1698083159027';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection" ADD "title" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection" ADD "privateNote" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection" ADD "textContext" character varying NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection" DROP COLUMN "textContext"`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection" DROP COLUMN "privateNote"`,
    );
    await queryRunner.query(`ALTER TABLE "reflection" DROP COLUMN "title"`);
  }
}
