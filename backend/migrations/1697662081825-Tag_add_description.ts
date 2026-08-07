import { MigrationInterface, QueryRunner } from 'typeorm';

export class TagAddDescription1697662081825 implements MigrationInterface {
  name = 'TagAddDescription1697662081825';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "tag" ADD "description" character varying NOT NULL DEFAULT ''`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "tag" DROP COLUMN "description"`);
  }
}
