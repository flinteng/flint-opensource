import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddGoalList1718909376878 implements MigrationInterface {
  name = 'AddGoalList1718909376878';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "goal_list" ("token" character varying NOT NULL, "title" character varying NOT NULL, "userToken" character varying NOT NULL, "organizationToken" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, CONSTRAINT "PK_1ca34024106587425a5a7201639" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "goal_list_followers_user" ("goalListToken" character varying NOT NULL, "userToken" character varying NOT NULL, CONSTRAINT "PK_60882e90735e4c26397092f3511" PRIMARY KEY ("goalListToken", "userToken"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b3e00ea852436454d2ffd1047d" ON "goal_list_followers_user" ("goalListToken") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_91386791ca6000ce17a0443b15" ON "goal_list_followers_user" ("userToken") `,
    );
    await queryRunner.query(
      `CREATE TABLE "goal_list_goals_goal" ("goalListToken" character varying NOT NULL, "goalToken" character varying NOT NULL, CONSTRAINT "PK_fff11f3d7565998e0f2bcd617e1" PRIMARY KEY ("goalListToken", "goalToken"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a65ce6509756ae6e5b4ba163d2" ON "goal_list_goals_goal" ("goalListToken") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_2cbba49da71cf86258a6a6d27d" ON "goal_list_goals_goal" ("goalToken") `,
    );
    await queryRunner.query(
      `ALTER TABLE "goal_list" ADD CONSTRAINT "FK_6060ee98db08db84f02d67f7e36" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal_list_followers_user" ADD CONSTRAINT "FK_b3e00ea852436454d2ffd1047d6" FOREIGN KEY ("goalListToken") REFERENCES "goal_list"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal_list_followers_user" ADD CONSTRAINT "FK_91386791ca6000ce17a0443b15f" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal_list_goals_goal" ADD CONSTRAINT "FK_a65ce6509756ae6e5b4ba163d21" FOREIGN KEY ("goalListToken") REFERENCES "goal_list"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal_list_goals_goal" ADD CONSTRAINT "FK_2cbba49da71cf86258a6a6d27d9" FOREIGN KEY ("goalToken") REFERENCES "goal"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "goal_list_goals_goal" DROP CONSTRAINT "FK_2cbba49da71cf86258a6a6d27d9"`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal_list_goals_goal" DROP CONSTRAINT "FK_a65ce6509756ae6e5b4ba163d21"`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal_list_followers_user" DROP CONSTRAINT "FK_91386791ca6000ce17a0443b15f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal_list_followers_user" DROP CONSTRAINT "FK_b3e00ea852436454d2ffd1047d6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal_list" DROP CONSTRAINT "FK_6060ee98db08db84f02d67f7e36"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_2cbba49da71cf86258a6a6d27d"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_a65ce6509756ae6e5b4ba163d2"`,
    );
    await queryRunner.query(`DROP TABLE "goal_list_goals_goal"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_91386791ca6000ce17a0443b15"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_b3e00ea852436454d2ffd1047d"`,
    );
    await queryRunner.query(`DROP TABLE "goal_list_followers_user"`);
    await queryRunner.query(`DROP TABLE "goal_list"`);
  }
}
