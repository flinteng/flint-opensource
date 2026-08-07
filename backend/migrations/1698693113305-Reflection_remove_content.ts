import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionRemoveContent1698693113305
  implements MigrationInterface
{
  name = 'ReflectionRemoveContent1698693113305';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "reflection" DROP COLUMN "content"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection" ADD "content" character varying NOT NULL`,
    );
  }
}
