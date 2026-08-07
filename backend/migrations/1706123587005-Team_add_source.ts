import { MigrationInterface, QueryRunner } from 'typeorm';

export class TeamAddSource1706123587005 implements MigrationInterface {
  name = 'TeamAddSource1706123587005';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "team" ADD "source" character varying NOT NULL DEFAULT 'MANUAL'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "team" DROP COLUMN "source"`);
  }
}
