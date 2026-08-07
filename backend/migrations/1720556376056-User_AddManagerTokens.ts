import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserAddManagerTokens1720556376056 implements MigrationInterface {
  name = 'UserAddManagerTokens1720556376056';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ADD "managerTokens" character varying array`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "managerTokens"`);
  }
}
