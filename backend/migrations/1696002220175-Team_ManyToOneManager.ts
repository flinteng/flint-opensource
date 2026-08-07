import { MigrationInterface, QueryRunner } from 'typeorm';

export class TeamManyToOneManager1696002220175 implements MigrationInterface {
  name = 'TeamManyToOneManager1696002220175';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "team" DROP CONSTRAINT "FK_ac122137f9d0796c2e4e5d649bc"`,
    );
    await queryRunner.query(
      `ALTER TABLE "team" DROP CONSTRAINT "REL_ac122137f9d0796c2e4e5d649b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "team" ADD CONSTRAINT "FK_ac122137f9d0796c2e4e5d649bc" FOREIGN KEY ("managerToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "team" DROP CONSTRAINT "FK_ac122137f9d0796c2e4e5d649bc"`,
    );
    await queryRunner.query(
      `ALTER TABLE "team" ADD CONSTRAINT "REL_ac122137f9d0796c2e4e5d649b" UNIQUE ("managerToken")`,
    );
    await queryRunner.query(
      `ALTER TABLE "team" ADD CONSTRAINT "FK_ac122137f9d0796c2e4e5d649bc" FOREIGN KEY ("managerToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
