import { MigrationInterface, QueryRunner } from 'typeorm';

export class TeamAddHrbp1708023757166 implements MigrationInterface {
  name = 'TeamAddHrbp1708023757166';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "team" ADD "hrbpToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "team" ADD CONSTRAINT "FK_ab4e09ff3ffa69f962e2443b84a" FOREIGN KEY ("hrbpToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "team" DROP CONSTRAINT "FK_ab4e09ff3ffa69f962e2443b84a"`,
    );
    await queryRunner.query(`ALTER TABLE "team" DROP COLUMN "hrbpToken"`);
  }
}
