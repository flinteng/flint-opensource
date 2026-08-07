import { MigrationInterface, QueryRunner } from 'typeorm';

export class TeamAddName1695999375484 implements MigrationInterface {
  name = 'TeamAddName1695999375484';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "team" ADD "name" character varying`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "team" DROP COLUMN "name"`);
  }
}
