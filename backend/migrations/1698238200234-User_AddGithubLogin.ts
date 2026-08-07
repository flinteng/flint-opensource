import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserAddGithubLogin1698238200234 implements MigrationInterface {
  name = 'UserAddGithubLogin1698238200234';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ADD "githubLogin" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "githubLogin"`);
  }
}
