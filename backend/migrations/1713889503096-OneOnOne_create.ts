import { MigrationInterface, QueryRunner } from 'typeorm';

export class OneOnOneCreate1713889503096 implements MigrationInterface {
  name = 'OneOnOneCreate1713889503096';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "one_on_one" ("token" character varying NOT NULL, "organizationToken" character varying NOT NULL, "privateNote" character varying NOT NULL, CONSTRAINT "PK_b8d22158c26947a5ea7c712b2df" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ADD CONSTRAINT "fk_one_on_one_organizationToken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "one_on_one" DROP CONSTRAINT "fk_one_on_one_organizationToken"`,
    );
    await queryRunner.query(`DROP TABLE "one_on_one"`);
  }
}
