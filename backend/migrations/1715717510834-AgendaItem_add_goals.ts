import { MigrationInterface, QueryRunner } from 'typeorm';

export class AgendaItemAddGoals1715717510834 implements MigrationInterface {
  name = 'AgendaItemAddGoals1715717510834';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "agenda_item_goals_goal" ("agendaItemToken" character varying NOT NULL, "goalToken" character varying NOT NULL, CONSTRAINT "PK_98ef85428c751278eb45e9bbe5a" PRIMARY KEY ("agendaItemToken", "goalToken"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d495d94b54605ec730e0d49273" ON "agenda_item_goals_goal" ("agendaItemToken") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_480be9dbd1feffc9cccdb354a6" ON "agenda_item_goals_goal" ("goalToken") `,
    );
    await queryRunner.query(
      `ALTER TABLE "agenda_item_goals_goal" ADD CONSTRAINT "FK_d495d94b54605ec730e0d49273a" FOREIGN KEY ("agendaItemToken") REFERENCES "agenda_item"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "agenda_item_goals_goal" ADD CONSTRAINT "FK_480be9dbd1feffc9cccdb354a6e" FOREIGN KEY ("goalToken") REFERENCES "goal"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agenda_item_goals_goal" DROP CONSTRAINT "FK_480be9dbd1feffc9cccdb354a6e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agenda_item_goals_goal" DROP CONSTRAINT "FK_d495d94b54605ec730e0d49273a"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_480be9dbd1feffc9cccdb354a6"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_d495d94b54605ec730e0d49273"`,
    );
    await queryRunner.query(`DROP TABLE "agenda_item_goals_goal"`);
  }
}
