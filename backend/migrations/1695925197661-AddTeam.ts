import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddTeam1695925197661 implements MigrationInterface {
  name = 'AddTeam1695925197661';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "team" ("token" character varying NOT NULL, "organizationToken" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, "managerToken" character varying, CONSTRAINT "REL_ac122137f9d0796c2e4e5d649b" UNIQUE ("managerToken"), CONSTRAINT "PK_7ff8408174bbae7eabf309dfbfc" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" ADD "teamToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "team" ADD CONSTRAINT "FK_ac122137f9d0796c2e4e5d649bc" FOREIGN KEY ("managerToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "team" ADD CONSTRAINT "fk_team_organizationtoken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" ADD CONSTRAINT "FK_8669ce1a5c21836f65b3709250c" FOREIGN KEY ("teamToken") REFERENCES "team"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" DROP CONSTRAINT "FK_8669ce1a5c21836f65b3709250c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "team" DROP CONSTRAINT "fk_team_organizationtoken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "team" DROP CONSTRAINT "FK_ac122137f9d0796c2e4e5d649bc"`,
    );
    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "teamToken"`);
    await queryRunner.query(`DROP TABLE "team"`);
  }
}
