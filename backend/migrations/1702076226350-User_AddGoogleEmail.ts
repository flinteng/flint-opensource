import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserAddGoogleEmail1702076226350 implements MigrationInterface {
  name = 'UserAddGoogleEmail1702076226350';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ADD "googleEmail" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "googleEmail"`);
  }
}
