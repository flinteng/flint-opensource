import { MigrationInterface, QueryRunner } from 'typeorm';

export class GoalAddParentSupporting1718203021059
  implements MigrationInterface
{
  name = 'GoalAddParentSupporting1718203021059';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "goal_parents_goal" ("goalToken_1" character varying NOT NULL, "goalToken_2" character varying NOT NULL, CONSTRAINT "PK_16b6d6af5cb1a1b5c290f60ef3a" PRIMARY KEY ("goalToken_1", "goalToken_2"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ecb15ddf5dfdea1043aa606b32" ON "goal_parents_goal" ("goalToken_1") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b1234df9ce06ab98c34cfbcd71" ON "goal_parents_goal" ("goalToken_2") `,
    );
    await queryRunner.query(
      `ALTER TABLE "goal_parents_goal" ADD CONSTRAINT "FK_ecb15ddf5dfdea1043aa606b32f" FOREIGN KEY ("goalToken_1") REFERENCES "goal"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal_parents_goal" ADD CONSTRAINT "FK_b1234df9ce06ab98c34cfbcd717" FOREIGN KEY ("goalToken_2") REFERENCES "goal"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "goal_parents_goal" DROP CONSTRAINT "FK_b1234df9ce06ab98c34cfbcd717"`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal_parents_goal" DROP CONSTRAINT "FK_ecb15ddf5dfdea1043aa606b32f"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_b1234df9ce06ab98c34cfbcd71"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_ecb15ddf5dfdea1043aa606b32"`,
    );
    await queryRunner.query(`DROP TABLE "goal_parents_goal"`);
  }
}
