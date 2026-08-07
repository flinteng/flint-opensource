import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddLoginToken1695317241653 implements MigrationInterface {
  name = 'AddLoginToken1695317241653';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "login_token" ("token" character varying NOT NULL, "userToken" character varying, CONSTRAINT "PK_94c63f478b8063d862726056279" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization" ADD "sandboxMode" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "login_token" ADD CONSTRAINT "FK_e518854417b3d8515776e69a46d" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "login_token" DROP CONSTRAINT "FK_e518854417b3d8515776e69a46d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "sandboxMode"`,
    );
    await queryRunner.query(`DROP TABLE "login_token"`);
  }
}
