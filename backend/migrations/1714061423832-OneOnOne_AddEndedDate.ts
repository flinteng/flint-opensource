import { MigrationInterface, QueryRunner } from 'typeorm';

export class OneOnOneAddEndedDate1714061423832 implements MigrationInterface {
  name = 'OneOnOneAddEndedDate1714061423832';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ADD "endedDate" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" ADD CONSTRAINT "FK_2d086437f40a81e953354c7dd15" FOREIGN KEY ("managerToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" DROP CONSTRAINT "FK_2d086437f40a81e953354c7dd15"`,
    );
    await queryRunner.query(`ALTER TABLE "one_on_one" DROP COLUMN "endedDate"`);
  }
}
