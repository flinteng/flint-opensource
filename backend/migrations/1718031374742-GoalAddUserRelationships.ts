import { MigrationInterface, QueryRunner } from 'typeorm';

export class GoalAddUserRelationships1718031374742
  implements MigrationInterface
{
  name = 'GoalAddUserRelationships1718031374742';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "goal_assigned_users_user" ("goalToken" character varying NOT NULL, "userToken" character varying NOT NULL, CONSTRAINT "PK_43fd489eb78fe54a82902fc805e" PRIMARY KEY ("goalToken", "userToken"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d27de232083cf48ba526d5ecb4" ON "goal_assigned_users_user" ("goalToken") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_f0c2e3654abf490bb28ed56fb7" ON "goal_assigned_users_user" ("userToken") `,
    );
    await queryRunner.query(
      `CREATE TABLE "goal_followers_user" ("goalToken" character varying NOT NULL, "userToken" character varying NOT NULL, CONSTRAINT "PK_e68ef25b139f1a729bfba21ddc0" PRIMARY KEY ("goalToken", "userToken"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_410d3ffd7dadf81819496f1cdc" ON "goal_followers_user" ("goalToken") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_83bb5e271b87b89abf53048968" ON "goal_followers_user" ("userToken") `,
    );
    await queryRunner.query(
      `ALTER TABLE "goal" ADD "isPublic" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal_assigned_users_user" ADD CONSTRAINT "FK_d27de232083cf48ba526d5ecb49" FOREIGN KEY ("goalToken") REFERENCES "goal"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal_assigned_users_user" ADD CONSTRAINT "FK_f0c2e3654abf490bb28ed56fb72" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal_followers_user" ADD CONSTRAINT "FK_410d3ffd7dadf81819496f1cdc6" FOREIGN KEY ("goalToken") REFERENCES "goal"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal_followers_user" ADD CONSTRAINT "FK_83bb5e271b87b89abf53048968d" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "goal_followers_user" DROP CONSTRAINT "FK_83bb5e271b87b89abf53048968d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal_followers_user" DROP CONSTRAINT "FK_410d3ffd7dadf81819496f1cdc6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal_assigned_users_user" DROP CONSTRAINT "FK_f0c2e3654abf490bb28ed56fb72"`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal_assigned_users_user" DROP CONSTRAINT "FK_d27de232083cf48ba526d5ecb49"`,
    );
    await queryRunner.query(`ALTER TABLE "goal" DROP COLUMN "isPublic"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_83bb5e271b87b89abf53048968"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_410d3ffd7dadf81819496f1cdc"`,
    );
    await queryRunner.query(`DROP TABLE "goal_followers_user"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_f0c2e3654abf490bb28ed56fb7"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_d27de232083cf48ba526d5ecb4"`,
    );
    await queryRunner.query(`DROP TABLE "goal_assigned_users_user"`);
  }
}
