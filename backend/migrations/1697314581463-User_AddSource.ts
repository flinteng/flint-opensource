import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserAddSource1697314581463 implements MigrationInterface {
  name = 'UserAddSource1697314581463';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ADD "source" character varying NOT NULL DEFAULT 'SLACK'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "source"`);
  }
}
