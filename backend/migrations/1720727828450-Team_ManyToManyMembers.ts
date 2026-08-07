import { MigrationInterface, QueryRunner } from 'typeorm';

export class TeamManyToManyMembers1720727828450 implements MigrationInterface {
  name = 'TeamManyToManyMembers1720727828450';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" DROP CONSTRAINT "FK_8669ce1a5c21836f65b3709250c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" DROP CONSTRAINT "FK_2d086437f40a81e953354c7dd15"`,
    );
    await queryRunner.query(
      `CREATE TABLE "team_members_user" ("teamToken" character varying NOT NULL, "userToken" character varying NOT NULL, CONSTRAINT "PK_d8e17b6b39de50580098acd5235" PRIMARY KEY ("teamToken", "userToken"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_6a983e7541f387737dba13d496" ON "team_members_user" ("teamToken") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_79dd4e8d30c0c37f870e6f301b" ON "team_members_user" ("userToken") `,
    );
    await queryRunner.query(
      `ALTER TABLE "team_members_user" ADD CONSTRAINT "FK_6a983e7541f387737dba13d496e" FOREIGN KEY ("teamToken") REFERENCES "team"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "team_members_user" ADD CONSTRAINT "FK_79dd4e8d30c0c37f870e6f301bb" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "team_members_user" DROP CONSTRAINT "FK_79dd4e8d30c0c37f870e6f301bb"`,
    );
    await queryRunner.query(
      `ALTER TABLE "team_members_user" DROP CONSTRAINT "FK_6a983e7541f387737dba13d496e"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_79dd4e8d30c0c37f870e6f301b"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_6a983e7541f387737dba13d496"`,
    );
    await queryRunner.query(`DROP TABLE "team_members_user"`);
    await queryRunner.query(
      `ALTER TABLE "user" ADD CONSTRAINT "FK_2d086437f40a81e953354c7dd15" FOREIGN KEY ("managerToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" ADD CONSTRAINT "FK_8669ce1a5c21836f65b3709250c" FOREIGN KEY ("teamToken") REFERENCES "team"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
