import { MigrationInterface, QueryRunner } from 'typeorm';

export class ImpactAddRelatedGoals1721329294647 implements MigrationInterface {
  name = 'ImpactAddRelatedGoals1721329294647';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "impact_related_goals_goal" ("impactToken" character varying NOT NULL, "goalToken" character varying NOT NULL, CONSTRAINT "PK_83110817b7572e1b670c1061c4f" PRIMARY KEY ("impactToken", "goalToken"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_273a21a6cb14e76f5d588162aa" ON "impact_related_goals_goal" ("impactToken") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d8fb47c88ec8277e2efea9787d" ON "impact_related_goals_goal" ("goalToken") `,
    );
    await queryRunner.query(
      `ALTER TABLE "impact_related_goals_goal" ADD CONSTRAINT "FK_273a21a6cb14e76f5d588162aa2" FOREIGN KEY ("impactToken") REFERENCES "impact"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "impact_related_goals_goal" ADD CONSTRAINT "FK_d8fb47c88ec8277e2efea9787dd" FOREIGN KEY ("goalToken") REFERENCES "goal"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "impact_related_goals_goal" DROP CONSTRAINT "FK_d8fb47c88ec8277e2efea9787dd"`,
    );
    await queryRunner.query(
      `ALTER TABLE "impact_related_goals_goal" DROP CONSTRAINT "FK_273a21a6cb14e76f5d588162aa2"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_d8fb47c88ec8277e2efea9787d"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_273a21a6cb14e76f5d588162aa"`,
    );
    await queryRunner.query(`DROP TABLE "impact_related_goals_goal"`);
  }
}
