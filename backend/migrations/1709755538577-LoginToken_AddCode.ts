import { MigrationInterface, QueryRunner } from 'typeorm';

export class LoginTokenAddCode1709755538577 implements MigrationInterface {
  name = 'LoginTokenAddCode1709755538577';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "login_token" ADD "code" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "login_token" ADD "createdDate" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "login_token" ADD "deletedDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "login_token" DROP COLUMN "deletedDate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "login_token" DROP COLUMN "createdDate"`,
    );
    await queryRunner.query(`ALTER TABLE "login_token" DROP COLUMN "code"`);
  }
}
