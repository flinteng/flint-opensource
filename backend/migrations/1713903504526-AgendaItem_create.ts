import { MigrationInterface, QueryRunner } from 'typeorm';

export class AgendaItemCreate1713903504526 implements MigrationInterface {
  name = 'AgendaItemCreate1713903504526';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "agenda_item" ("token" character varying NOT NULL, "text" character varying NOT NULL, "organizationToken" character varying NOT NULL, "assignedUserToken" character varying NOT NULL, "completedDate" TIMESTAMP, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, CONSTRAINT "PK_84a93ac3d66058d17144bef9c6d" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "one_on_one_agenda_agenda_item" ("oneOnOneToken" character varying NOT NULL, "agendaItemToken" character varying NOT NULL, CONSTRAINT "PK_dca1d5f4a27c1af0cdae305a249" PRIMARY KEY ("oneOnOneToken", "agendaItemToken"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_33ffc9865968e789dd00a8b164" ON "one_on_one_agenda_agenda_item" ("oneOnOneToken") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a4a28e7498ff999f9b7b1d712e" ON "one_on_one_agenda_agenda_item" ("agendaItemToken") `,
    );
    await queryRunner.query(
      `ALTER TABLE "agenda_item" ADD CONSTRAINT "FK_48097ae0d804af9292e784c7391" FOREIGN KEY ("assignedUserToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "agenda_item" ADD CONSTRAINT "fk_agenda_item_organizationToken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one_agenda_agenda_item" ADD CONSTRAINT "FK_33ffc9865968e789dd00a8b164c" FOREIGN KEY ("oneOnOneToken") REFERENCES "one_on_one"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one_agenda_agenda_item" ADD CONSTRAINT "FK_a4a28e7498ff999f9b7b1d712e8" FOREIGN KEY ("agendaItemToken") REFERENCES "agenda_item"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "one_on_one_agenda_agenda_item" DROP CONSTRAINT "FK_a4a28e7498ff999f9b7b1d712e8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one_agenda_agenda_item" DROP CONSTRAINT "FK_33ffc9865968e789dd00a8b164c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agenda_item" DROP CONSTRAINT "fk_agenda_item_organizationToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agenda_item" DROP CONSTRAINT "FK_48097ae0d804af9292e784c7391"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_a4a28e7498ff999f9b7b1d712e"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_33ffc9865968e789dd00a8b164"`,
    );
    await queryRunner.query(`DROP TABLE "one_on_one_agenda_agenda_item"`);
    await queryRunner.query(`DROP TABLE "agenda_item"`);
  }
}
